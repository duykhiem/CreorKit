import gzip
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch
import free3d as lib


def triangle():
    return {'asset':{'version':'2.0'},'buffers':[{'uri':'mesh.bin','byteLength':36}],
            'bufferViews':[{'buffer':0,'byteLength':36}],'images':[{'uri':'textures/color.png'}],
            'accessors':[{'count':3,'bufferView':0,'componentType':5126,'type':'VEC3'}],
            'meshes':[{'primitives':[{'attributes':{'POSITION':0}}]}]}


class FreeTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base=Path(tmp.name)
        for k, path in [('CACHE', self.base), ('ROOT', self.base/'explainer_3d')]:
            stub=patch.object(lib,k,path)
            stub.start()
            self.addCleanup(stub.stop)

    def test_search(self):
        index={'alarm':{'name':'Alarm Clock','polycount':10},
               'tree':{'name':'Forest','tags':['clock'],'polycount':200000}}
        self.assertEqual(lib.candidates('đồng hồ',index)[0][1],'ph-alarm')
        self.assertFalse(lib.candidates('Khủng long',index))
        self.assertEqual(lib.english('T-Rex'),'tyrannosaurus rex')

    def test_aliases_preserve_qualifiers_and_reject_untranslated_names(self):
        self.assertIn('t-rex skull',lib.expand('tyrannosaurus rex skull'))
        self.assertNotIn('trex',lib.expand('tyrannosaurus rex skull'))
        self.assertIn('fridge',lib.expand('refrigerator'))
        self.assertIn('manual winding clock',lib.expand('clock',['manual winding clock']))
        with self.assertRaises(ValueError):
            lib.expand('đồ dùng nhà bếp')
        index={'fridge':{'name':'Fridge'},'ice':{'name':'ice box'},'wall':{'name':'wall'}}
        self.assertEqual({x[1] for x in lib.candidates('refrigerator',index,['ice box'])},{'ph-fridge','ph-ice'})

    def test_sketchfab(self):
        example=dict(uid='a'*32,name='Dinosaur',user={'displayName':'artist'},
                     isDownloadable=True,faceCount=6000,animationCount=0,
                     license={'uid':'7c23a1ba438d4306920229c12afcb5f9'})
        data=[example,dict(example,license=None),dict(example,license={'uid':'by-nc'}),
              dict(example,isDownloadable=False),dict(example,isAgeRestricted=True)]
        for i,row in enumerate(data):
            row['uid']=f'{i:032x}'
        with patch.object(lib,'fetch',return_value=json.dumps({'results':data})) as fetch:
            self.assertEqual(len(lib.sketchfab('khủng long')),1)
            urls=[c.args[0] for c in fetch.call_args_list]
            self.assertTrue(any('q=dinosaur&' in url for url in urls))
            self.assertTrue(any('q=dino&' in url for url in urls))
            self.assertFalse(any('khung' in url for url in urls))

    def test_objaverse(self):
        uid='a'*32
        path='glbs/000-045/'+uid+'.glb'
        api='https://api.sketchfab.com/v3/models/'+uid
        old=dict(uid=uid,uri=api,name='Scan',license='cc0',isDownloadable=True,
                 isAgeRestricted=False,user=dict(uid='b'*32,displayName='Artist'))
        live=dict(old,isProtected=False,license=dict(slug='cc0',
                  uri='https://api.sketchfab.com/v3/licenses/'+lib.SF_CC0))
        def packed(record):
            return gzip.compress(json.dumps({uid:record}).encode())
        raw=lib.bundle(triangle(),lambda p:bytes(36) if p=='mesh.bin' else b'\x89PNG\r\n\x1a\nfixture')
        with patch.object(lib,'fetch',side_effect=[packed(path),packed(old),json.dumps(live)]) as read:
            self.assertEqual(lib.objaverse(uid)['author'],['Artist'])
            self.assertEqual([call.args[0] for call in read.call_args_list],
                [lib.OBJAVERSE+'object-paths.json.gz',lib.OBJAVERSE+'metadata/000-045.json.gz',api])
        key='ov-'+uid
        for change in (dict(license=None),dict(isDownloadable=False),dict(uid='c'*32),
                       dict(user=dict(uid='d'*32,displayName='Artist')),dict(isProtected=True)):
            with patch.object(lib,'fetch',return_value=json.dumps(dict(live,**change))) as read:
                with self.assertRaises(ValueError):
                    lib.get(key,'2k')
                self.assertEqual(read.call_count,1)
        with patch.object(lib,'fetch',side_effect=[json.dumps(live),raw]) as read:
            lib.get(key,'2k')
            self.assertEqual(read.call_args.args[0],lib.OBJAVERSE+path)
        self.assertEqual(lib.verify(self.base/key)['sha256'],lib.sha(raw))

    def test_objaverse_rejects_unsafe_paths(self):
        with patch.object(lib,'archive_entry',return_value='../../untrusted.glb'),patch.object(lib,'fetch') as read:
            for uid in ['abc','a'*32]:
                with self.assertRaises(ValueError):
                    lib.objaverse(uid)
            read.assert_not_called()
        with self.assertRaises(ValueError):
            lib.fetch(lib.OBJAVERSE+'../other-file')
        with self.assertRaises(ValueError):
            lib.DatasetRedirect().redirect_request(None,None,302,'',{},'https://test.invalid/file')

    def test_unsafe_input(self):
        for name in ['../secret.bin','https://test.invalid/a','C:\\test','%2e%2e/file']:
            doc=triangle()
            doc['buffers'][0]['uri']=name
            with self.assertRaises(ValueError):
                lib.bundle(doc,lambda s:self.fail('unexpected read'))
        with self.assertRaises(ValueError):
            lib.fetch('https://other.invalid/file')

    def test_zip_to_glb_and_selection(self):
        pack='kenney-nature-kit'
        path=self.base/'fixture.zip'
        with zipfile.ZipFile(path,'w') as z:
            z.writestr('Models/Tree.gltf',json.dumps(triangle()))
            z.writestr('Models/mesh.bin',bytes(36))
            z.writestr('Models/textures/color.png',b'\x89PNG\r\n\x1a\nfixture')
            z.writestr('../escape.glb',bytes(5))
        lib.index_kenney(pack,path)
        key=pack+'-tree'
        self.assertEqual(list(lib.read_json(self.base/(pack+'.json'))['items']),[key])
        lib.get(key,'2k')
        folder=self.base/key
        self.assertEqual(lib.verify(folder)['triangles'],1)
        with self.assertRaises(ValueError):
            lib.select(folder,'sample','not previewed')
        target=self.base/'videos/sample'
        target.mkdir(parents=True)
        (target/'script.json').write_text('{}')
        (folder/'preview.png').write_bytes(b'preview')
        lib.write_json(folder/'review.json',dict(asset=lib.verify(folder)['sha256'],sheet=lib.sha(b'preview')))
        lib.select(folder,'sample','Right scale')
        self.assertTrue((target/'assets'/(key+'.source.json')).exists())
        (folder/'assets/object.glb').write_bytes(b'modified')
        with self.assertRaises(ValueError):
            lib.verify(folder)


if __name__=='__main__':
    unittest.main()
