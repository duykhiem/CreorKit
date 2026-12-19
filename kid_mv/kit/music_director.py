"""Compile an editable, local agent-authored direction.json into the kids_mv timeline."""
from collections import Counter
from copy import deepcopy
import json
import re
from pathlib import Path

if __package__:
    from . import kids_story as story
    from . import music_lips
    from .music_lyrics import _words, _mouth_track
else:
    import kids_story as story
    import music_lips
    from music_lyrics import _words, _mouth_track

ANIMALS = set("duck bird cat pig mouse rooster bee dinosaur".split())
PEOPLE = {"child", "fox", "rabbit"}
ACTIONS = set("idle sing walk hop dance listen".split())
PET_ACTIONS = ACTIONS | set("run fly swim paw eat yawn sleep crow hover roar".split())
PERSON_ACTIONS = ACTIONS | set("wave clap point".split())
OBJECTS = set("ball yarn cake flower door star bell kite leaf note seed gift".split())
LANDMARKS = set("garden pond grove station house meadow".split())
MOODS = set("smile joy surprise worried sleep wink curious determined".split())
ROLES = {**story.ACTORS, "bé": "child"}
NAMES = {v: k for k, v in ROLES.items()}
OBJECT_NAMES = {v: k for k, v in story.TARGETS.items()}
OBJECT_NAMES.update(ball="bóng", kite="diều", bell="chuông", leaf="lá", star="sao",
                    note="nốt nhạc", seed="hạt mầm", gift="quà")
LOCATIONS = {"swim": "pond", "fly": "grove", "hover": "garden", "eat": "house"}
TRANSITIONS = {"auto","handoff","relay","gaze","follow","cut","hold","reveal"}
EXTRA_TARGETS = {"quả bóng": "ball", "diều": "kite", "chuông": "bell", "chiếc lá": "leaf",
                 "ngôi sao": "star", "nốt nhạc": "note", "hạt mầm": "seed", "món quà": "gift"}


def _options(tl):
    opts = tl["director"]
    if opts is True:
        return {}
    if not isinstance(opts, dict):
        raise ValueError("director expects true or an object")
    return opts


def _allowed(kind):
    return PET_ACTIONS if kind in ANIMALS else PERSON_ACTIONS


def _pitches(subject, prop, roles, repeats, moving, targets):
    # Comparable starting points. The agent replaces them with stories for this song.
    items = [
        ("search", f"Dấu vết của {prop}", f"{subject} tìm nơi {prop} vừa xuất hiện.",
         f"Thoáng thấy {prop} ở mép khung.", f"Đường đi của {prop} dẫn trở lại điểm xuất phát đã đổi khác.",
         [2+int(moving), 2+int(targets), 2+int(repeats)]),
        ("relay", f"Cùng chuyền {prop}", f"Mỗi bạn giúp {prop} đi thêm một chặng.",
         f"{subject} chưa thể tự đưa {prop} đến đích.", "Những người đã giúp đỡ cùng nhận ra thành quả.",
         [1+int(targets)+int(roles>1), 1+int(roles>1)+int(targets), 1+int(roles>1)+int(moving)]),
        ("echo", "Một tiếng gọi, nhiều lời đáp", f"{subject} thử gọi và chờ một phản hồi.",
         "Một cử chỉ nhỏ chưa có ai đáp lại.", "Cử chỉ lúc đầu được cả nhóm hoặc cảnh vật đáp lại.",
         [2+int(repeats), 2+int(not targets), 2+int(not moving)])]
    return [dict(id=i, title=t, premise=p, setup=a, payoff=b,
                 scores=dict(zip(["lyrics","readability","variation"],scores)))
            for i,t,p,a,b,scores in items]


def _draft_singers(tl, raw, cfg):
    """Keep an unnamed response with its lead and stage explicit singer turns.

    This affects newly suggested beats only. Authored beats are never rewritten.
    """
    names = story._lexicon(cfg, "aliases", story.ACTORS)
    previous = None
    rows = []
    for i, line in enumerate(tl["lyrics"], 1):
        words = _words(line)
        named = any(story._matches(words, names))
        parts = [e for e in raw if e["line"] == i]
        if i > 1 and line["start"] - tl["lyrics"][i-2]["end"] > 2:
            previous = None
        for part in parts:
            default = part["actor"] if named or not previous else previous
            last = None
            for w in words:
                if not part["start"] <= w["start"] < part["end"]:
                    continue
                actor = w.get("singer", line.get("singer", default))
                if not isinstance(actor, str) or not actor:
                    raise ValueError("singer must be an actor ID")
                if last and actor == last["actor"]:
                    continue
                if last:
                    last["end"] = w["start"]
                    last = dict(line=i, actor=actor, start=w["start"], end=part["end"], action="sing")
                else:
                    last = {**part, "actor": actor}
                rows.append(last)
            if last:
                previous = last["actor"]
    return rows


def draft(tl):
    """Make an editable first pass. Never silently overwrite the creative pass."""
    opts = _options(tl)
    for field in ("aliases", "verbs", "targets"):
        if not isinstance(opts.get(field, {}), dict):
            raise ValueError(f"director.{field} expects a map")
    cast = deepcopy(tl["cast"])
    lead = tl.get("music", {}).get("singer") or next(iter(cast))
    cfg = {"aliases": {"bé": lead, **opts.get("aliases", {})},
           "verbs": opts.get("verbs", {}), "targets": {**EXTRA_TARGETS, **opts.get("targets", {})}}
    warnings = []
    raw = list(story._draft({**tl, "story": cfg, "music": {**tl.get("music", {}), "singer": lead}}, [], warnings))
    sync = music_lips.enabled(tl)
    legacy_singers = sync and music_lips.policy(tl) == "legacy"
    if legacy_singers:
        raw = _draft_singers(tl, raw, cfg)
    rows = []
    for i,line in enumerate(tl["lyrics"],1):
        parts = [e for e in raw if e["line"] == i]
        if not parts:
            parts = [{"actor":lead,"action":"sing","start":line["start"],"end":line["end"]}]
        # LRC and TXT splits are tied to word indices so retiming is safe.
        words = _words(line)
        for j,e in enumerate(parts):
            actor, action = e["actor"], e["action"]
            if actor not in cast:
                if actor not in ANIMALS | PEOPLE:
                    raise ValueError(f"Unknown role {actor}. Add its kind to song.cast.")
                cast[actor] = {"kind":actor}
            kind = cast[actor]["kind"]
            if action not in _allowed(kind):
                warnings.append(f"Line {i}: choose a supported pose for {actor} ({action}).")
                action = {"run":"walk","paw":"point","clap":"dance","wave":"hop"}.get(action,"listen")
            row = dict(id=f"l{i}-{j+1}",line=i,actor=actor,action=action)
            if legacy_singers and action == "sleep":
                # The lyric that announces bedtime still has audible syllables.
                row["vocal"] = True
            if j:
                row["start"] = {"word":next(n for n,w in enumerate(words,1) if w["start"]==e["start"])}
                rows[-1]["end"] = row["start"].copy()
            if "target" in e:
                row["target"] = e["target"]
            rows.append(row)
    if not rows:
        rows=[dict(id="opening",start=0,end=tl["duration"],actor=lead,action="listen")]
    roles = set(e["actor"] for e in rows)
    prop = next((e["target"] for e in rows if e.get("target")), None)
    subject = NAMES.get(cast[rows[0]["actor"]]["kind"],lead).capitalize()
    counts = Counter(tuple(story._terms(l["text"])) for l in tl["lyrics"])
    options = _pitches(subject, OBJECT_NAMES.get(prop,prop or "giai điệu"),len(roles),
                       max(counts.values(),default=0)>1,
                       any(e["action"] in ("run","walk","fly","swim") for e in rows), bool(prop))
    chosen = max(options,key=lambda p:sum(p["scores"].values()))
    seen = Counter()
    for j,e in enumerate(rows):
        text = tuple(story._terms(tl["lyrics"][e["line"]-1]["text"])) if "line" in e else ()
        repeated = seen[text] and (not j or rows[j-1].get("line")!=e.get("line"))
        seen[text]+=1
        if e["action"]=="sleep":
            e["mood"]="sleep"
        elif repeated:
            e.update(mood="joy",view="front",framing="medium")
            if e["action"]=="sing":
                e["action"]="dance"
        elif j==0:
            e["mood"]="curious"
        elif j==len(rows)-1:
            e["mood"]="joy"
        if e["action"] in LOCATIONS:
            e["location"]=LOCATIONS[e["action"]]
        if j==0 and not e.get("location"):
            e["location"]="meadow"
    return dict(version=1, draft=True, pitches=options, selected=chosen["id"],
                **({"voiceEvents": []} if sync and not legacy_singers else {}),
                reason="Điểm gợi ý từ từ khóa và lần lặp. Agent cần viết lại theo ý nghĩa bài hát.",
                initial={}, beats=rows, notes=warnings[1:])


def _resolve(tl, plan):
    rows = plan.get("beats")
    if not isinstance(rows,list) or not rows:
        raise ValueError("direction.beats requires at least one beat")
    warnings=[]
    result=[]
    for i,raw in enumerate(rows):
        if not isinstance(raw,dict):
            raise ValueError(f"Invalid beat {i+1}")
        row={**raw,"id":raw.get("id",f"b{i+1}")}
        for field in ("enter", "start", "contact", "changeAt", "end", "exit"):
            anchor = row.get(field)
            if isinstance(anchor, dict) and "beat" in anchor:
                n = anchor["beat"]
                if type(n) is not int or not 1 <= n <= len(tl["beats"]) or "word" in anchor:
                    raise ValueError(f"{row['id']}.{field} needs one valid beat index (1-based)")
                row[field] = tl["beats"][n-1] + story._number(anchor.get("offset", 0), "offset")
        for field in ("intention", "result", "name", "singer"):
            if field in row:
                story._name(row[field], field)
        if type(row.get("vocal", True)) is not bool:
            raise ValueError("vocal must be boolean")
        e=story._compile(tl,row,i,warnings)
        # Keep only authored windows and framing. Automatic ones belong to blocking.
        e={key:e[key] for key in sorted(set(row)|{"actor","action","start","end"})}
        if e["actor"] not in tl["cast"]:
            raise ValueError(f"Unknown actor {e['actor']} in {e['id']}")
        kind=tl["cast"][e["actor"]]["kind"]
        if e["action"] not in _allowed(kind):
            raise ValueError(f"{kind} cannot perform {e['action']} in {e['id']}")
        for key,choices in (("transition",TRANSITIONS),("mood",MOODS),
                            ("framing",story.BANDS),("view",{"front","profile","threeQuarter"})):
            if key in e and (not isinstance(e[key],str) or e[key] not in choices):
                raise ValueError(f"Invalid {key} for {e['id']}")
        if e.get("facing",1) not in (1,-1):
            raise ValueError("facing must be -1 or 1")
        if not isinstance(e.get("location",""),str):
            raise ValueError("location must be a string")
        result.append(e)
    result.sort(key=lambda e:e["start"])
    if len({e["id"] for e in result})!=len(result):
        raise ValueError("Duplicate direction beat id")
    return result


def _cover(rows,tl,concept):
    # Leave room for an authored bridge. Fill only uncovered rests.
    full=[]
    location = "meadow"
    for row in rows:
        location = row.setdefault("location", location)
    for i in range(len(rows)+1):
        left=rows[i-1] if i else None
        right=rows[i] if i<len(rows) else None
        start=left["end"] if left else 0
        end=right["start"] if right else tl["duration"]
        if start>end+1e-8:
            raise ValueError(f"Overlapping primary beats near {start:.3f}s. Use enter/exit for reactions.")
        if end-start>=max(.42,1/tl["fps"]):
            pick=right or left
            act="listen" if right else "dance"
            if not right and left["action"]=="sleep":
                act="sleep"
            if left and right and concept=="search":
                pick=left
            gap=dict(id=f"rest-{i}",actor=pick["actor"],action=act,
                     start=start,end=end,location=pick.get("location") or (left or {}).get("location","meadow"),
                     mood="sleep" if act=="sleep" else "curious" if right else "joy",
                     intention="Báo trước câu tiếp theo" if right else "Giữ kết quả cuối bài",
                     instrumental=True)
            full.append(gap)
        elif full:
            full[-1]["end"]=end
        elif right:
            right["start"]=0
        if right:
            full.append(right)
    return full

def _voice(tl,events,manual):
    """Assign syllables once, only to the active role. Preserve user cues."""
    if music_lips.enabled(tl):
        return music_lips.assign(tl, events, manual)
    if "lipSync" in tl.get("music", {}):
        return []
    result=list(manual)
    if tl.get("music",{}).get("singer"):
        groups={}
        for line in tl["lyrics"]:
            for word in _words(line):
                middle=(word["start"]+word["end"])/2
                e=next((b for b in events if b["start"]<=middle<b["end"]),None)
                if e and e.get("vocal",True) and e["action"] not in ("sleep","yawn","eat"):
                    actor=e.get("singer",e["actor"])
                    if actor not in tl["cast"]:
                        raise ValueError("Unknown singer "+str(actor))
                    groups.setdefault(actor,[]).append(word)
        for actor,words in groups.items():
            result=_mouth_track({"lyrics":[{"words":words}],"duration":tl["duration"],"mouthCues":result},actor)
    return sorted(result,key=lambda c:c["start"])


def _designs(tl,plan):
    for name,options,allowed in [("props",plan.get("props",{}),OBJECTS),
                                 ("locations",plan.get("locations",{}),LANDMARKS)]:
        if not isinstance(options,dict):
            raise ValueError(f"{name} must map IDs to artwork")
        rows=tl["props"] if name=="props" else [{"id":k,"anchor":k} for k in
              dict.fromkeys(e.get("location") for e in tl["story"]["events"] if e.get("location"))]
        for row in rows:
            key=row["id"]
            style=options.get(key,{})
            if isinstance(style,str):
                style={"kind":style}
            if not isinstance(style,dict):
                raise ValueError(f"Invalid design for {key}")
            kind=style.get("kind",key if key in allowed else ("ball" if name=="props" else "meadow"))
            if not isinstance(kind,str) or kind not in allowed|{"custom"}:
                raise ValueError(f"Unknown {name} kind {kind}. Use custom and implement in scene.js.")
            if name=="props" and key not in allowed and "kind" not in style and not plan.get("draft",True):
                raise ValueError(f"Missing {name} design for {key}. Specify a kind or use custom.")
            row["kind"]=kind
            for attr in ["color","scale","visibleIf","hideAfter"]:
                if attr in style:
                    row[attr]=style[attr]
            if story._number(row.get("scale",1),"scale")<=0:
                raise ValueError(f"Invalid scale for {key}")
            if "visibleIf" in row and not isinstance(row["visibleIf"],dict):
                raise ValueError("visibleIf must be a state map")
            if "hideAfter" in row:
                story._number(row["hideAfter"],"hideAfter")
        tl[name]=rows


def _family_designs(cast, families):
    """Only fill missing colour traits. Never copy outfits, acting or ages."""
    if not isinstance(families, dict):
        raise ValueError("families must map family IDs to designs")
    for name, family in families.items():
        story._name(name, "family id")
        if not isinstance(family, dict):
            raise ValueError(f"Invalid family {name}")
        palette = family.get("palette", {})
        if not isinstance(palette, dict):
            raise ValueError(f"Invalid family palette for {name}")
        for field, color in palette.items():
            if (field not in {"fur", "skin", "hair", "iris", "nose"}
                    or not isinstance(color, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", color)):
                raise ValueError(f"Invalid family palette {name}.{field}, expected a colour trait in #RRGGBB")
        members = family.get("members")
        if not isinstance(members, dict) or len(members) < 2:
            raise ValueError(f"Family {name} needs at least two distinct members")
        for actor, profile in members.items():
            if actor not in cast or not isinstance(profile, dict):
                raise ValueError(f"Unknown actor or invalid family profile for {actor} in {name}")
            for field in ("role", "age", "styling", "temperament"):
                if field in profile:
                    story._name(profile[field], f"{name}.{actor}.{field}")
            cast[actor] = {**palette, **cast[actor]}


def direct_song(tl,plan=None,manual_cues=()):
    if __package__:
        from .director_blocking import block
        from .director_perspective import compile_perspective
        from .director_review import review
    else:
        from director_blocking import block
        from director_perspective import compile_perspective
        from director_review import review
    opts=_options(tl)
    if not isinstance(tl.get("cast"),dict) or not tl["cast"]:
        raise ValueError("director needs a cast")
    if any(not isinstance(a, dict) or not isinstance(a.get("kind"), str) for a in tl["cast"].values()):
        raise ValueError("Each cast member needs a kind")
    seed_safety = plan is None and tl.get("safetyReview")
    plan=draft(tl) if plan is None else deepcopy(plan)
    if not isinstance(plan,dict) or plan.get("version",1)!=1:
        raise ValueError("Expected direction.json version 1")
    if not isinstance(plan.get("cast",{}),dict):
        raise ValueError("direction.cast must map IDs to roles")
    cast=tl["cast"]={**tl["cast"],**plan.get("cast",{})}
    rows=plan.get("beats")
    if isinstance(rows,list):
        for b in rows:
            actor=b.get("actor") if isinstance(b,dict) else None
            if isinstance(actor,str) and actor in ANIMALS|PEOPLE:
                cast.setdefault(actor,{"kind":actor})
    for name,spec in cast.items():
        if not isinstance(spec,dict) or not isinstance(spec.get("kind"),str) or spec.get("kind") not in PEOPLE|ANIMALS:
            raise ValueError(f"Unsupported kind for {name}")
    _family_designs(cast, plan.get("families", {}))
    if seed_safety:
        if __package__:
            from .director_safety import scaffold
        else:
            from director_safety import scaffold
        scaffold(tl, plan)
    pitches=plan.get("pitches",[])
    if not isinstance(pitches,list) or not all(isinstance(p,dict) and p.get("id") for p in pitches):
        raise ValueError("pitches must be an array with IDs")
    ids = [story._name(p["id"], "pitch id") for p in pitches]
    if len(set(ids)) != len(ids):
        raise ValueError("Pitch IDs must be distinct")
    if type(plan.get("draft", True)) is not bool:
        raise ValueError("draft must be boolean")
    for pitch in pitches:
        if "scores" in pitch:
            scores = pitch["scores"]
            if not isinstance(scores, dict) or any(
                type(scores.get(k)) is not int or scores[k] not in range(1, 4)
                for k in ("lyrics", "readability", "variation")
            ):
                raise ValueError("Score lyrics, readability and variation from 1 to 3")
    pick=next((p for p in pitches if p["id"]==plan.get("selected")),None)
    if (pitches or plan.get("selected")) and not pick:
        raise ValueError("selected must be a pitch id")
    tl["direction"]={**(pick or {}),**{k:v for k,v in plan.items() if k not in ("beats","cast","props","locations")}}
    tl["title"]=tl["direction"].get("title",tl.get("title",""))
    events=_cover(_resolve(tl,plan),tl,plan.get("selected"))

    seed=plan.get("seed",opts.get("seed",1))
    if type(seed) is not int:
        raise ValueError("director seed must be an integer")
    projection = compile_perspective(plan,cast,tl["duration"])
    if projection:
        tl["perspective"] = projection
    board=block(events,cast,tl["duration"],seed=seed,perspective=projection)
    normalized=board.pop("events")
    tl.update(board)
    if "landscape" in plan:
        if not isinstance(plan["landscape"], dict):
            raise ValueError("landscape must be an object")
        tl["world"]["landscape"].update(plan["landscape"])
    if "camera" in plan:
        tl["world"]["camera"]=plan["camera"]
    tl["shots"]=[dict(start=e["start"],name=e.get("name") or e["id"],actors={},
                      cut=e.get("transition")=="cut") for e in normalized]
    tl["story"]=story.direct({**tl,"story":{"initial":plan.get("initial",{}),"events":normalized}})
    moments=tl["story"]["events"]
    _designs(tl,plan)
    tl["mouthCues"]=_voice(tl,moments,manual_cues)
    tl["directorReview"]=review(tl)
    if music_lips.enabled(tl):
        tl["directorReview"].extend(music_lips.review(tl, moments))
        tl["directorReview"].sort(key=lambda item:item.get("at", -1))
    if plan.get("draft", True):
        tl["directorReview"].insert(0, dict(code="draft", severity="info",
            message="Agent cần biên tập ý tưởng, diễn xuất và chuyển cảnh theo bản thu trước khi duyệt."))
    elif len(pitches) != 3 or not plan.get("reason") or any(not p.get("scores") for p in pitches):
        tl["directorReview"].append(dict(code="pitch-review", severity="warning",
            message="Kiểm tra ba ý tưởng, điểm từng phương án và lý do chọn."))
    for warning in plan.get("notes", []):
        tl["directorReview"].append(dict(code="author-note", severity="info", message=str(warning)))
    # Store the editable source separately from the normalized timeline.
    return plan


def storyboard(tl):
    d=tl["direction"]
    def fmt(v):
        return str(v).replace("|","／").replace("\n"," ").replace("<","&lt;")
    def time(t):
        return f"{int(t//60):02d}:{t%60:05.2f}"
    rows=["# "+fmt(tl.get("title") or "Bảng phân cảnh"),"",
          "Bản nháp cần agent biên tập." if d.get("draft",True) else "Bản biên tập của dự án.",""]
    if tl.get("proportions"):
        rows += ["## Dáng và tỉ lệ", ""]
        for actor, profile in tl["proportions"].items():
            share = profile.get("headShare")
            info = f" · tỉ lệ đầu khi đứng {share:.0%}" if share else " · theo dáng riêng của loài"
            rows.append(f"- {fmt(actor)} · {profile['posture']}{info}")
        rows += ["", "Xem cả thân, hai chân và bàn chân ở dáng nghỉ, bước và tiếp đất.", ""]
    if "perspective" in tl:
        p = tl["perspective"]
        rows += ["", "## Tầm vóc và khoảng cách", "",
                 f"Mặt sàn gần {p['nearY']} · chân trời {p['horizonY']} · máy quay 1×"]
        for actor, spec in p["actors"].items():
            rows.append(f"- {actor} · cao {spec['height']:g} · mốc chân {spec.get('ground', 'cùng mặt phẳng')}")
    for name, family in d.get("families", {}).items():
        palette = ", ".join(f"{k} {v}" for k, v in family.get("palette", {}).items())
        rows += [f"## Gia đình {fmt(name)}", "", "Màu chung · "+fmt(palette or "chưa chọn"), ""]
        for actor, profile in family["members"].items():
            description = " · ".join(profile.get(k, "…") for k in ("role", "age", "styling", "temperament"))
            rows.append(f"- **{fmt(actor)}** · {fmt(description)}")
        rows.append("")
    for p in d.get("pitches",[]):
        mark=" (đã chọn)" if p["id"]==d.get("selected") else ""
        score = p.get("scores", {})
        detail = f" · {sum(score[k] for k in ('lyrics','readability','variation'))}/9" if score else ""
        rows.append(f"- **{fmt(p.get('title',p['id']))}**{mark}{detail} · {fmt(p.get('premise',''))}")
        check = p.get("safety")
        if isinstance(check, dict):
            rows.append(f"  - An toàn · {fmt(check.get('decision', 'pending'))} · {fmt(check.get('reason', ''))}")
    if isinstance(d.get("safety"), dict) and isinstance(d["safety"].get("spans"), list):
        rows += ["", "## Hành vi trẻ có thể bắt chước", ""]
        for span in d["safety"]["spans"]:
            if isinstance(span, dict):
                rows.append(f"- {fmt(span.get('start'))}–{fmt(span.get('end'))} s · "
                            f"{fmt(span.get('action',''))} → {fmt(span.get('outcome',''))} · "
                            f"{fmt(span.get('hazards'))} · {fmt(span.get('caregiver',''))} "
                            f"{fmt(span.get('mitigation',''))}")
    rows+=["",fmt(d.get("reason","")),"",fmt(d.get("setup",""))+" → "+fmt(d.get("payoff","")),"",
          "| Giây | Câu | Vai và hành động | Ý định → kết quả | Nơi | Chuyển cảnh | Chiều cao |",
          "|---|---|---|---|---|---|---|"]
    for e in tl["story"]["events"]:
        cue=tl["lyrics"][e["line"]-1]["text"] if "line" in e else "Nhạc đệm"
        parts=[time(e["start"])+"–"+time(e["end"]),cue,
               " ".join([e["actor"],e["action"],e.get("target","")]),
               e.get("intention","")+" → "+e.get("result",""),e.get("location",""),
               e.get("transition",""),f'{e["height"]:.0%}']
        rows.append("| "+" | ".join(map(fmt,parts))+" |")
    rows+=["","## Mốc cần kiểm tra",""]
    for item in tl["directorReview"]:
        mark = time(item["at"])+" · " if "at" in item else ""
        rows.append(f"- {mark}{fmt(item.get('code'))} · {fmt(item.get('message'))}")
    rows+=["- "+fmt(w) for w in tl["story"]["warnings"]+tl.get("musicWarnings",[])]
    return "\n".join(rows)+"\n"


def export_packet(tl,plan):
    if __package__:
        from .director_brief import build_brief
    else:
        from director_brief import build_brief
    def write(filename,data,mode="w"):
        text=json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+"\n"
        with Path(filename).open(mode,encoding="utf8") as f:
            f.write(text)
    write("director-brief.json",build_brief(tl))
    if not Path("direction.json").exists():
        write("direction.json",plan,"x")
    write("director-review.json",tl["directorReview"])
    Path("storyboard.md").write_text(storyboard(tl),encoding="utf8")
