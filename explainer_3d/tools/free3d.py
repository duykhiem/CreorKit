"""Search free CC0 models, inspect renders, then stage one reviewed GLB for a video."""
import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import struct
import subprocess
import sys
import unicodedata
from urllib.parse import urlsplit, unquote, urlencode
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'assets' / 'local' / 'free3d'
PACKS = json.loads((ROOT / 'tools/kenney.json').read_text(encoding='utf8'))
TERMS = json.loads((ROOT / 'tools/model_terms.json').read_text(encoding='utf8'))
LEMO = ('desk_lamp_arm_01', 'tea_set_01')
INDEX = 'https://api.polyhaven.com/assets?t=models'
OBJAVERSE = 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/'
SF_CC0 = '7c23a1ba438d4306920229c12afcb5f9'
LIMIT = 256 * 1024**2
UA = 'CreorKit/1.0 (local 3D browser; github.com/duykhiem/CreorKit)'
TRANSLATE = {
    'dong ho bao thuc':'alarm clock', 'dong ho':'clock', 'may quay':'video camera',
    'may anh':'camera', 'den ban':'desk lamp', 'bo tra':'tea set', 'am tra':'teapot',
    'khung long':'dinosaur', 'khung long bao chua':'tyrannosaurus rex', 't rex':'tyrannosaurus rex',
    'may giat':'washing machine', 'tu lanh':'refrigerator',
    'ghe':'chair', 'ban':'table', 'may khoan':'drill', 'xe dap':'bicycle',
    'binh hoa':'vase', 'cay':'tree', 'da':'rock', 'leu':'tent', 'nha':'house',
    'xe lan':'wheelchair', 'den':'lamp', 'dien thoai':'telephone', 'chuot':'rat',
    'tuong':'statue', 'mo hinh':'model', 'tao':'apple', 'giay':'shoe'
}


def safe_id(key):
    if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,119}', key):
        raise ValueError('Invalid asset ID')
    return key


def write_json(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf8')


def read_json(path):
    return json.loads(path.read_text(encoding='utf8'))


def sha(data):
    return hashlib.sha256(data).hexdigest()


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError('Unexpected redirect. Check the source manually.')


class DatasetRedirect(urllib.request.HTTPRedirectHandler):
    """Only Objaverse requests may follow redirects to Hugging Face storage."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlsplit(newurl)
        if target.scheme != 'https' or target.netloc not in (
            'huggingface.co', 'cas-bridge.xethub.hf.co', 'us.aws.cdn.hf.co',
            'cdn-lfs.huggingface.co', 'cdn-lfs.hf.co'):
            raise ValueError('Unexpected Objaverse redirect')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, limit=LIMIT):
    u = urlsplit(url)
    dataset = url.startswith(OBJAVERSE) and re.fullmatch(
        r'object-paths\.json\.gz|metadata/\d{3}-\d{3}\.json\.gz|glbs/\d{3}-\d{3}/[a-f0-9]{32}\.glb',
        url[len(OBJAVERSE):])
    if not dataset and (u.scheme != 'https' or u.netloc not in ('api.polyhaven.com', 'dl.polyhaven.org', 'dl.polyhaven.com', 'api.sketchfab.com')):
        raise ValueError('Unexpected download host')
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    handler = DatasetRedirect() if dataset else NoRedirect()
    with urllib.request.build_opener(handler).open(req, timeout=65) as res:
        data = res.read(limit + 1)
    if len(data) > limit:
        raise ValueError('Asset exceeds size limit')
    return data


def catalog(refresh=False, offline=False):
    path = CACHE / 'polyhaven.json'
    if refresh or (not offline and not path.exists()):
        data = json.loads(fetch(INDEX, 16 * 1024**2))
        if not data or not all(v.get('type') == 2 for v in data.values()):
            raise ValueError('Invalid Poly Haven model index')
        write_json(path, data)
    return read_json(path) if path.exists() else {}


def tokens(s):
    s = unicodedata.normalize('NFKD', s.lower().replace('đ','d')).encode('ascii','ignore').decode()
    return re.findall('[a-z0-9]+', s)


def english(query):
    phrase = ' '.join(tokens(query))
    if not phrase:
        raise ValueError('Enter a subject')
    if phrase in TRANSLATE:
        return TRANSLATE[phrase]
    if not query.isascii():
        raise ValueError('Translate the subject to English before searching')
    return phrase


def expand(query, aliases=()):
    """Replace the longest known noun phrase, preserving qualifiers such as 'skull'."""
    primary=english(query)
    names=[primary]
    for alias in aliases:
        if not alias.isascii() or not tokens(alias):
            raise ValueError('Use English aliases')
        names.append(' '.join(alias.lower().split()))
    matches=[]
    for group in TERMS:
        for item in group:
            key=' '.join(tokens(item))
            pattern=r'\b'+re.escape(key)+r'\b'
            if re.search(pattern,primary):
                matches.append((len(key),pattern,group))
    if matches:
        _,pattern,group=max(matches,key=lambda m:m[0])
        names.extend(re.sub(pattern,item,primary,count=1) for item in group)
    return list(dict.fromkeys(names))


PARTS={'skull','cranium','bone','footprint','tooth','foot','femur','head','claw','jaw','teeth','skeleton'}


def relevance(queries,title,tags):
    """Compare full phrases. No bonus for a longer synonym or a single matching word."""
    label=set(tokens(title))
    terms=label|set(tokens(tags))
    scores=[]
    for i,q in enumerate(queries):
        wanted=set(tokens(q))
        if not wanted <= terms:
            continue
        score=52+38*len(wanted & label)/len(wanted)-(3 if i else 0)
        if label==wanted:
            score+=5
        scores.append(score)
    if not scores:
        return None
    return max(scores)


def candidates(query, index, aliases=()):
    queries=expand(query,aliases)
    hits = []
    def consider(key, name, tags, quality, desc):
        score=relevance(queries,name,tags)
        if score is not None:
            hits.append((score+quality, key, desc))
    for file in CACHE.glob('*/source.json'):
        rec=read_json(file)
        title=rec.get('title',rec['id'])
        consider(rec['id'], title, '', 15, f"Local | {rec['provider']} | {title} | {rec['triangles']:,} triangles | preview")
    for key, meta in index.items():
        polys = meta.get('polycount') or 0
        pixels = max(meta.get('max_resolution') or [0])
        quality = min(9, polys/8000) + min(4, pixels/1024)
        consider('ph-'+key, meta['name'], ' '.join(meta.get('tags', [])+meta.get('categories', [])),
                 quality, f"Poly Haven | {meta['name']} | {polys:,} polys | max {pixels}px | https://polyhaven.com/a/{key}")
    for key, pack in PACKS.items():
        path = CACHE / (key+'.json')
        if path.exists():
            for slug, member in read_json(path)['items'].items():
                consider(slug, PurePosixPath(member).stem, '', -8, 'Kenney | background | '+member)
        else:
            consider(key, pack['title'], ' '.join(pack['tags']), -15,
                     'Kenney | ZIP required | '+pack['source_url'])
    return sorted(hits, key=lambda h: (-h[0], h[1]))


def sketchfab(query,aliases=()):
    # Public search only. Never contact Objaverse or download a file here.
    queries=expand(query,aliases)
    unique={}
    for q in queries:
        params=urlencode(dict(type='models',q=q,downloadable='true',licenses='cc0',count=24))
        results=json.loads(fetch('https://api.sketchfab.com/v3/search?'+params,8*1024**2))
        for item in results['results']:
            unique.setdefault(item['uid'],item)
    hits=[]
    for m in unique.values():
        if (not m.get('isDownloadable') or m.get('isAgeRestricted') or
                (m.get('license') or {}).get('uid')!=SF_CC0):
            continue
        uid=m['uid']
        if not re.fullmatch('[0-9a-f]{32}',uid):
            continue
        title=' '.join(m['name'].split())
        tags={t['name'].lower() for t in m.get('tags',[])}
        score=relevance(queries,title,' '.join(tags))
        if score is None:
            continue
        score+=min(m['faceCount']/16000,9)
        if any(tag in tags for tag in ('scan','3dscan','photogrammetry')):
            score+=3
        link='https://sketchfab.com/models/'+uid
        hits.append((score,'sf-'+uid,f"Sketchfab CC0 | {title} | {m['faceCount']:,} faces | {m['animationCount']} clips | {link}"))
        write_json(CACHE/('sf-'+uid+'.json'),dict(provider='Sketchfab',title=title,
                   author=[m['user']['displayName']],source=link,license_url='https://creativecommons.org/publicdomain/zero/1.0/'))
    return hits


def archive_entry(filename, uid):
    # Only the compressed index and the requested metadata shard are cached.
    path = CACHE / 'objaverse-1' / filename
    cached = path.is_file()
    size = 48 * 1024**2
    data = path.read_bytes() if cached else fetch(OBJAVERSE + filename, size)
    with gzip.GzipFile(fileobj=io.BytesIO(data)) as stream:
        payload = stream.read(128 * 1024**2 + 1)
    if len(payload) > 128 * 1024**2:
        raise ValueError('Objaverse index exceeds size limit')
    entries = json.loads(payload)
    if not isinstance(entries, dict):
        raise ValueError('Invalid Objaverse index')
    if not cached:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    if uid not in entries:
        raise ValueError('UID absent from Objaverse 1.0 ' + filename)
    return entries[uid]


def objaverse(uid):
    if not re.fullmatch('[a-f0-9]{32}', uid):
        raise ValueError('Expected a 32-character Sketchfab UID')
    path = archive_entry('object-paths.json.gz', uid)
    match = re.fullmatch(r'glbs/([0-9]{3}-[0-9]{3})/' + uid + r'\.glb', path)
    if not match:
        raise ValueError('Unexpected Objaverse path')
    shard = 'metadata/' + match[1] + '.json.gz'
    old = archive_entry(shard, uid)
    api = 'https://api.sketchfab.com/v3/models/' + uid
    live = json.loads(fetch(api, 4 * 1024**2))
    lic = live.get('license') or {}
    if (old.get('license') != 'cc0' or lic.get('slug') != 'cc0' or
            lic.get('uri') != 'https://api.sketchfab.com/v3/licenses/' + SF_CC0 or
            lic.get('uid', SF_CC0) != SF_CC0 or live.get('isProtected') is not False):
        raise ValueError('Expected a public CC0 model in both records')
    for record in (old, live):
        if (record.get('uid') != uid or record.get('uri') != api or
                record.get('isDownloadable') is not True or record.get('isAgeRestricted') is not False):
            raise ValueError('Model identity or download status cannot be verified')
    user = live.get('user') or {}
    artist = user.get('uid') or ''
    author = (user.get('displayName') or '').strip()
    if (not author or not re.fullmatch('[0-9a-f]{32}', artist) or
            (old.get('user') or {}).get('uid') != artist):
        raise ValueError('Sketchfab uploader mismatch')
    return dict(provider='Objaverse 1.0 (Allen Institute for AI)', uid=uid,
                origin=OBJAVERSE + path, metadata=OBJAVERSE + shard,
                dataset='https://huggingface.co/datasets/allenai/objaverse', dataset_license='ODC-By-1.0',
                source='https://sketchfab.com/models/' + uid, title=old['name'],
                author=[author], uploader_uid=artist, description=old.get('description',''),
                archived_license='cc0', current_license=lic['uri'],
                license_url='https://creativecommons.org/publicdomain/zero/1.0/')


def import_sketchfab(key,path):
    if not re.fullmatch('sf-[0-9a-f]{32}',key):
        raise ValueError('Use a CC0 ID from search --sketchfab')
    info=read_json(CACHE/(key+'.json'))
    if path.stat().st_size>LIMIT:
        raise ValueError('GLB too large')
    raw=path.read_bytes()
    details=inspect_glb(raw)
    folder=CACHE/key
    (folder/'assets').mkdir(parents=True,exist_ok=True)
    with (folder/'assets/object.glb').open('xb') as f:
        f.write(raw)
    write_json(folder/'source.json',dict(id=key,license='CC0-1.0',sha256=sha(raw),
               origin='manual GLB import, source matched by operator',**info,**details))
    print(key,details)


def bundle(doc, read):
    """Pack glTF into a portable GLB. Resolve only entries in the supplied manifest."""
    if doc.get('asset', {}).get('version') != '2.0':
        raise ValueError('Expected glTF 2.0')
    blob = bytearray()
    def append(data):
        if len(blob)+len(data)>LIMIT:
            raise ValueError('Combined model too large')
        offset = len(blob)
        blob.extend(data)
        blob.extend(b'\0'*(-len(blob)%4))
        return offset
    def resource(uri):
        name = unquote(uri)
        if not name or re.search(r'[:\\?#]',name) or name.startswith('/') or '..' in name.split('/'):
            raise ValueError('Invalid glTF URI')
        return read(name)
    offsets = []
    for buf in doc['buffers']:
        data = resource(buf['uri'])
        if len(data) < buf['byteLength']:
            raise ValueError('Truncated buffer')
        offsets.append(append(data))
    views = doc.setdefault('bufferViews', [])
    for view in views:
        view['byteOffset'] = offsets[view['buffer']]+view.get('byteOffset',0)
        view['buffer'] = 0
    for img in doc.get('images', []):
        if 'uri' not in img:
            continue
        data = resource(img.pop('uri'))
        if data.startswith(b'\x89PNG\r\n\x1a\n'):
            img['mimeType']='image/png'
        elif data.startswith(b'\xff\xd8'):
            img['mimeType']='image/jpeg'
        else:
            raise ValueError('Expected PNG or JPEG')
        img['bufferView']=len(views)
        views.append({'buffer':0,'byteOffset':append(data),'byteLength':len(data)})
    doc['buffers']=[{'byteLength':len(blob)}]
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    return struct.pack('<4sIII4s', b'glTF',2,28+len(header)+len(blob),len(header),b'JSON')+header+struct.pack('<I4s',len(blob),b'BIN\0')+blob


def inspect_glb(raw):
    if len(raw)<28 or len(raw)>LIMIT or raw[:8]!=b'glTF\x02\0\0\0' or struct.unpack_from('<I',raw,8)[0]!=len(raw):
        raise ValueError('Invalid GLB 2.0')
    doc=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
    if any('uri' in x for x in doc.get('buffers',[])+doc.get('images',[])):
        raise ValueError('Model depends on external files')
    primitives=[p for m in doc['meshes'] for p in m['primitives']]
    triangles=sum(doc['accessors'][p.get('indices',p['attributes']['POSITION'])]['count']//3
                  for p in primitives if p.get('mode',4)==4)
    if not triangles:
        raise ValueError('No triangle geometry')
    mats=doc.get('materials',[])
    return dict(triangles=triangles, meshes=len(doc['meshes']), materials=len(mats),
                images=len(doc.get('images',[])), normals=any('normalTexture' in m for m in mats),
                roughness=any('metallicRoughnessTexture' in m.get('pbrMetallicRoughness',{}) for m in mats),
                clips=[c.get('name',i) for i,c in enumerate(doc.get('animations',[]))])


def poly(key, resolution):
    meta=catalog()[key]
    gltf=json.loads(fetch('https://api.polyhaven.com/files/'+key,8*1024**2))['gltf']
    entry=gltf[resolution]['gltf']
    files=entry.get('include',{})
    if len(files)>80 or sum(x['size'] for x in [entry,*files.values()])>LIMIT:
        raise ValueError('Select a smaller resolution')
    def verified(f):
        data=fetch(f['url'],f['size'])
        if len(data)!=f['size'] or hashlib.md5(data).hexdigest()!=f['md5']:
            raise ValueError('Poly Haven checksum mismatch')
        return data
    raw=bundle(json.loads(verified(entry)),lambda name: verified(files[name]))
    return raw,dict(source='https://polyhaven.com/a/'+key, author=list(meta['authors']),
                    provider='Poly Haven',license_url='https://polyhaven.com/license',
                    resolution=resolution,download=entry['url'])


def index_kenney(key, archive):
    pack=PACKS[key]
    if archive.stat().st_size>LIMIT:
        raise ValueError('ZIP too large')
    with zipfile.ZipFile(archive) as z:
        items={}
        for member in z.namelist():
            p=PurePosixPath(member)
            if p.suffix.lower() not in ('.glb','.gltf') or p.is_absolute() or '..' in p.parts:
                continue
            slug=safe_id(key+'-'+'-'.join(tokens(p.stem)))
            if slug in items and items[slug]!=member:
                raise ValueError('Duplicate asset '+slug)
            items[slug]=member
    if not items:
        raise ValueError('No glTF or GLB files')
    digest=sha(archive.read_bytes())
    target=CACHE/(key+'-'+digest+'.zip')
    if not target.exists():
        shutil.copyfile(archive,target)
    write_json(CACHE/(key+'.json'),dict(sha256=digest,items=items))
    print(pack['title'],len(items),'models |',digest)


def kenney(slug):
    key=next((k for k in PACKS if slug.startswith(k+'-')),None)
    if not key:
        raise ValueError('Unknown ID. Search for a model or index a Kenney ZIP first.')
    pack=PACKS[key]
    index=read_json(CACHE/(key+'.json'))
    member=index['items'][slug]
    digest=index['sha256']
    archive=CACHE/(key+'-'+digest+'.zip')
    if sha(archive.read_bytes())!=digest:
        raise ValueError('ZIP checksum mismatch')
    with zipfile.ZipFile(archive) as z:
        def read(file):
            if z.getinfo(file).file_size>LIMIT:
                raise ValueError('ZIP member too large')
            return z.read(file)
        raw=read(member)
        if member.lower().endswith('.gltf'):
            raw=bundle(json.loads(raw),lambda name:read(str(PurePosixPath(member).parent/name)))
    return raw,dict(provider='Kenney',author=['Kenney'],source=pack['source_url'],
                    license_url=pack['license_url'],archive_sha256=digest,member=member)


def lemo(key):
    if key not in LEMO:
        raise ValueError('Unknown Lemo asset')
    folder=(ROOT/'assets/local/polyhaven'/key).resolve()
    def local(name):
        file=(folder/name).resolve()
        if not file.is_relative_to(folder) or file.stat().st_size>LIMIT:
            raise ValueError('Unexpected resource')
        return file.read_bytes()
    raw=bundle(json.loads(local(key+'.gltf')),local)
    return raw,dict(provider='Poly Haven',author=list(catalog(offline=True).get(key,{}).get('authors',{})),
                    source='https://polyhaven.com/a/'+key,license_url='https://polyhaven.com/license',
                    resolution='1k',origin='Lemo-Opuscar / core/assets/polyhaven/'+key)


def get(key, resolution):
    safe_id(key)
    if (CACHE/key/'source.json').exists():
        print(json.dumps(verify(CACHE/key),ensure_ascii=False,indent=2))
        return
    name=key+'-'+resolution if key.startswith('ph-') else key
    folder=CACHE/name
    if not (folder/'source.json').exists():
        if key.startswith('ph-'):
            raw,info=poly(key[3:],resolution)
        elif key.startswith('lemo-'):
            raw,info=lemo(key[5:])
        elif key.startswith('ov-'):
            info=objaverse(key[3:])
            raw=fetch(info['origin'])
        else:
            raw,info=kenney(key)
        details=inspect_glb(raw)
        (folder/'assets').mkdir(parents=True,exist_ok=True)
        (folder/'assets/object.glb').write_bytes(raw)
        write_json(folder/'source.json', dict(id=name,license='CC0-1.0',sha256=sha(raw),**info,**details))
    print(json.dumps(verify(folder),ensure_ascii=False,indent=2))


def verify(folder):
    rec=read_json(folder/'source.json')
    if rec['license']!='CC0-1.0' or rec['id']!=folder.name or sha((folder/'assets/object.glb').read_bytes())!=rec['sha256']:
        raise ValueError('Invalid source or cache changed')
    return rec


def preview(folder):
    rec=verify(folder)
    shutil.copyfile(ROOT/'kit/model_preview.js',folder/'scene.js')
    write_json(folder/'timeline.json',dict(w=900,h=1100,fps=30,duration=4,channel='',lines=[dict(id='QA',t0=0,t1=4,syl=[])]))
    subprocess.run(['node',ROOT/'kit/render.mjs','still','0','front.png','1','angle.png','2','back.png','3','detail.png'],cwd=folder,check=True)
    subprocess.run(['ffmpeg','-y','-v','error','-i','front.png','-i','angle.png','-i','back.png','-i','detail.png',
                    '-filter_complex','hstack=inputs=4,scale=1800:550:flags=lanczos','-frames:v','1','preview.png'],cwd=folder,check=True)
    write_json(folder/'review.json', {'asset':rec['sha256'],'sheet':sha((folder/'preview.png').read_bytes())})
    print(folder)


def select(folder, video, reason):
    rec=verify(folder)
    if not reason.strip() or not (folder/'review.json').exists() or read_json(folder/'review.json')!={
            'asset':rec['sha256'],'sheet':sha((folder/'preview.png').read_bytes())}:
        raise ValueError('Review the four views first and record why this model fits')
    workspace = ROOT.parent if (ROOT.parent/'tools/new_video.py').is_file() else ROOT
    dst=workspace/'videos'/safe_id(video)
    if not (dst/'script.json').is_file():
        raise ValueError('Create the video with tools/new_video.py first')
    out=dst/'assets'
    out.mkdir(exist_ok=True)
    target=out/(folder.name+'.glb')
    if target.exists() and sha(target.read_bytes())!=rec['sha256']:
        raise ValueError('Refusing to replace a modified asset')
    if not target.exists():
        shutil.copyfile(folder/'assets/object.glb',target)
    write_json(target.with_suffix('.source.json'),dict(**rec,selection=reason))
    print(target,rec['source'])
    print(f"await model('assets/{target.name}', {{mode:'pbr'}})")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    actions=parser.add_subparsers(dest='cmd',required=True)
    s=actions.add_parser('search')
    s.add_argument('query')
    s.add_argument('--alias',action='append',default=[],help='Extra English name, repeat for synonyms')
    s.add_argument('--limit',type=int,default=10)
    s.add_argument('--sketchfab',action='store_true',help='Include public downloadable CC0 results')
    opts=s.add_mutually_exclusive_group()
    opts.add_argument('--refresh',action='store_true')
    opts.add_argument('--offline',action='store_true')
    k=actions.add_parser('kenney')
    k.add_argument('pack',choices=PACKS)
    k.add_argument('zip',type=Path)
    local=actions.add_parser('import-sf',help='Import an official GLB from the matching CC0 Sketchfab page')
    local.add_argument('id')
    local.add_argument('glb',type=Path)
    lookup=actions.add_parser('objaverse',help='Check one public Sketchfab UID in Objaverse 1.0, without downloading a GLB')
    lookup.add_argument('uid')
    g=actions.add_parser('get')
    g.add_argument('id',help='ph-ID, ov-UID, indexed Kenney model, lemo-desk_lamp_arm_01 or lemo-tea_set_01')
    g.add_argument('--res',choices=['1k','2k','4k'],default='2k')
    actions.add_parser('preview').add_argument('id')
    use=actions.add_parser('select')
    use.add_argument('id')
    use.add_argument('video')
    use.add_argument('--reason',required=True)
    a=parser.parse_args()
    CACHE.mkdir(exist_ok=True,parents=True)
    if a.cmd=='search':
        if a.sketchfab and a.offline:
            parser.error('--sketchfab requires a network connection')
        queries=expand(a.query,a.alias)
        print('English search:', ' / '.join(queries))
        results=candidates(a.query,catalog(a.refresh,a.offline),a.alias)
        if a.sketchfab:
            results+=sketchfab(a.query,a.alias)
        show_results(results,queries,a.limit)
        if not results:
            print('No match. Try English synonyms or check other free collections. No model selected.')
    elif a.cmd=='kenney':
        index_kenney(a.pack,a.zip)
    elif a.cmd=='import-sf':
        import_sketchfab(a.id,a.glb)
    elif a.cmd=='objaverse':
        print(json.dumps(dict(id='ov-'+a.uid,**objaverse(a.uid)),ensure_ascii=False,indent=2))
    elif a.cmd=='get':
        get(a.id,a.res)
    elif a.cmd=='preview':
        preview(CACHE/safe_id(a.id))
    elif a.cmd=='select':
        select(CACHE/safe_id(a.id),a.video,a.reason)


def show_results(results,queries,limit):
    seen=set()
    wanted=set(tokens(' '.join(queries)))
    groups=[[],[],[]]
    for _,key,desc in sorted(results,key=lambda h:(-h[0],h[1])):
        # Prefer an already reviewed local copy over a duplicate in a remote listing.
        identity=re.sub(r'-[124]k$','',key) if key.startswith('ph-') else key
        identity=identity.replace('lemo-','ph-',1)
        if identity in seen:
            continue
        seen.add(identity)
        name=desc.split('|')[2 if desc.startswith(('Local |','Kenney | background')) else 1]
        title=set(tokens(name))
        part=(title & PARTS)-wanted
        full=any(set(tokens(q))<=title for q in queries)
        groups[1 if part else 0 if full else 2].append((key,desc))
    for label,items in zip(('Candidates to review','Parts / skeletons','Tag matches only (verify subject)'),groups):
        if items:
            print(label)
            for key,desc in items[:limit]:
                print(key,'|',desc)


if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf8')
    try:
        main()
    except (ValueError,OSError,KeyError,zipfile.BadZipFile,subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
