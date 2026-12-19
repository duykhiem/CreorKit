"""Static editorial pass over a compiled kids_mv timeline. No file or media access."""
from itertools import groupby, pairwise
import math

if __package__:
    from .director_safety import review_safety
else:
    from director_safety import review_safety


def _gaps(start, end, intervals):
    """Complement of the union, even when several actors perform together."""
    for a, b in intervals:
        if a >= end:
            break
        if a > start:
            yield start, a
        start = max(start, b)
    if start < end:
        yield start, end


def _story(tl, events, note):
    if not events:
        note("missing-story", "Chưa có hành động để đối chiếu với bài hát.")
        return
    spans = [(e["start"], e["end"]) for e in events]
    lyrics = [(line["start"], line["end"]) for line in tl.get("lyrics", [])]
    for i, (a, b) in enumerate(lyrics, 1):
        if sum(y - x for x, y in _gaps(a, b, spans)) > (b - a) / 2:
            note("lyric-gap", f"Câu {i} thiếu hành động ở hơn nửa thời lượng. Kiểm tra cả nốt ngân.", at=a)
    for a, b in _gaps(0, tl["duration"], sorted(spans + lyrics)):
        if b - a >= 4:
            note("bridge-gap", f"Từ {a:g} đến {b:g} giây chưa có lời hay hành động. "
                 "Cân nhắc dẫn mắt bằng đạo cụ hoặc giữ cảnh có chủ đích.", at=a)

    direction = tl.get("direction")
    if direction is not None and not (direction.get("setup") and direction.get("payoff")):
        note("story-arc", "Xác định chi tiết mở đầu và cách khán giả thấy nó trở lại ở kết bài.")
    if len(events) >= 3 and not any(e.get("result") or e.get("set") for e in events):
        note("missing-result", "Sau mỗi hành động, điều gì thay đổi để dẫn sang câu sau?", level="info")

    def pattern(e):
        return tuple(e.get(k) for k in ("action", "framing", "mood", "transition"))

    for _, group in groupby(events, pattern):
        run = list(group)
        if (len(run) >= 4 and run[-1]["end"] - run[0]["start"] >= 4
                and all(0 <= b["start"] - a["end"] <= .5 for a, b in pairwise(run))):
            note("repetition", f"{len(run)} hành động liền nhau cùng kiểu diễn và cỡ cảnh. "
                 "Nếu giữ vũ điệu lặp, thử thay đổi phản ứng hoặc hệ quả.", run[0], level="info")

    state = dict(tl["story"].get("initial", {}))
    for e in sorted((e for e in events if e.get("set")), key=lambda e: e["changeAt"]):
        if e["changeAt"] < e.get("contact", 0):
            note("early-change", "Kết quả xuất hiện trước khi chạm. Kiểm tra thứ tự nhân quả.", e, e["changeAt"])
        if all(k in state and state[k] == v for k, v in e["set"].items()):
            note("same-state", "Toàn bộ giá trị đã có từ trước. Có thiếu bước đặt lại trạng thái?", e,
                 e["changeAt"], "info")
        state.update(e["set"])


def _finite(n):
    return type(n) in (int, float) and math.isfinite(n)


def _valid_path(keys):
    # Match trajectory() in web/kids/director.js. A single fixed pose is valid.
    return (isinstance(keys, list) and bool(keys)
            and all(isinstance(k, list) and len(k) in (3, 4) and len(k) == len(keys[0])
                    and all(map(_finite, k)) and k[0] >= 0 and (len(k) == 3 or k[3] > 0)
                    for k in keys)
            and all(a[0] < b[0] for a, b in pairwise(keys)))


def _bounds(keys, t):
    """Endpoints bound each monotone segment. No approximation of the easing curve."""
    for i, k in enumerate(keys):
        if k[0] >= t:
            return (k, k) if i == 0 or k[0] == t else (keys[i-1], k)
    return keys[-1], keys[-1]


def _contact(e, path, pose, props, paths, note):
    t = e.get("contact")
    prop = props.get(e.get("target"))
    if t is None or not prop:
        return
    if not prop["start"] <= t <= prop["end"]:
        note("prop-absent", f"Đạo cụ {prop['id']} vắng mặt lúc chạm.", e, t)
        return
    target = paths.get(prop["path"])
    if not _valid_path(target):
        return
    actor = _bounds(path, t)
    obj = _bounds(target, t)
    scale = max(k[3] if len(k) == 4 else pose.get("scale", 1) for k in actor)
    # Conservative world-space allowance from actor origin. Check exact pose in stills.
    reach = 600 * scale + 40 * prop.get("scale", 1)
    for axis in (1, 2):
        a, b = sorted(k[axis] for k in actor)
        c, d = sorted(k[axis] for k in obj)
        if max(c - b, a - d) > reach:
            note("distant-contact", f"{prop['id']} có vẻ ngoài tầm với. Xem lại dáng và đường đi.", e, t)
            break


def _tracks(tl, events, props, note):
    paths = tl.get("paths", {})
    index = {e["id"]: e for e in events}
    windows, actors = {}, {}
    for key, path in paths.items():
        if not _valid_path(path):
            note("bad-path", f"Đường {key} có mốc hoặc tọa độ sai.", level="error")
    for i, track in enumerate(tl.get("performances", [])):
        event = index.get(track.get("event"))
        if track.get("event") is not None and not event:
            note("unknown-event", f"performances[{i}] trỏ đến sự kiện không tồn tại.", level="error")
            continue
        e = event or {}
        actor = track.get("actor", e.get("actor"))
        start = track.get("start", e.get("enter", 0))
        end = track.get("end", e.get("exit", tl["duration"]))
        if (actor not in tl.get("cast", {}) or not _finite(start) or not _finite(end)
                or not 0 <= start < end <= tl["duration"] + 1e-6):
            note("invalid-track", f"Kiểm tra nhân vật và thời gian của performances[{i}].", e, level="error")
            continue
        actors.setdefault(actor, []).append((start, end, e))
        for key in ("path", "aim"):
            ref = track.get(key)
            if key == "aim" and not ref:
                continue
            valid = ref in paths if isinstance(ref, str) else _valid_path(ref)
            if not valid:
                note("invalid-track-path", f"Kiểm tra performances[{i}].{key} và tên đường.", e, start, "error")
        if not event or actor != e["actor"]:
            continue  # Supporting actors may share a cue.
        windows.setdefault(e["id"], []).append((start, end))
        pose = track.get("pose", {})
        if (pose.get("action") and pose["action"] != e["action"] and not pose.get("keys")
                and start < e["end"] and end > e["start"]):
            note("action-override", f"Dáng {pose['action']} ghi đè hành động {e['action']}.", e, level="info")
        path = track.get("path")
        if isinstance(path, str):
            path = paths.get(path)
        if not _valid_path(path):
            continue
        if (e["action"] in ("run", "walk", "fly", "swim") and start <= e["start"] and end >= e["end"]
                and all(k[1:3] == path[0][1:3] for k in path)):
            note("in-place", f"{actor} diễn {e['action']} tại chỗ. Kiểm tra chuyển động nền.", e, level="info")
        if start <= e.get("contact", -1) < end:
            _contact(e, path, pose, props, paths, note)
    for actor, rows in actors.items():
        until = 0
        for start, end, e in sorted(rows, key=lambda r: r[0]):
            if start < until:
                note("track-overlap", f"{actor} có hai đường diễn cùng lúc.", e, start, "error")
            until = max(until, end)
    for e in events:
        if e["id"] in windows and not any(
                start < e["end"] and end > e["start"] for start, end in windows[e["id"]]):
            note("missed-action", "Đường diễn của vai chính nằm ngoài thời gian hành động.", e)
    return windows


def _camera(tl, note):
    # Other runtime camera formats (anchors, subjects) are evaluated by kids_qa.mjs.
    camera = tl.get("world", {}).get("camera", [])
    for a, b in pairwise(camera):
        if not all(isinstance(k, dict) and all(_finite(k.get(axis)) for axis in ("at", "x", "y", "zoom"))
                   for k in (a, b)):
            continue
        dt = b["at"] - a["at"]
        if dt <= 0:
            note("camera-time", "Mốc máy quay phải tăng dần.", at=b["at"], level="error")
        elif not b.get("cut"):
            shift = max(abs(b["x"] - a["x"]) / 1600, abs(b["y"] - a["y"]) / 900)
            screens = shift * min(a["zoom"], b["zoom"])
            if screens > max(.25, 1.5 * dt):
                note("fast-pan", "Máy lia nhanh. Xem lại điểm dừng và thời gian chuyển vai.", at=a["at"])


def _joins(tl, events, windows, props, note):
    links = {(tr["from"], tr["to"]): tr for tr in tl.get("transitions", [])}
    frame = 1 / tl.get("fps", 60)
    for a, b in pairwise(events):
        if a["actor"] == b["actor"] or abs(b["start"] - a["end"]) > frame:
            continue
        tr = links.get((a["id"], b["id"]), {})
        kind = tr.get("type", b.get("transition"))
        if kind == "cut":
            continue
        if links and not tr:
            note("missing-link", f"Chưa có chuyển cảnh từ {a['id']} sang {b['id']}.", b)
        t = tr.get("at", b["start"])
        via = tr.get("via")
        if via and via in props:
            prop = props[via]
            if not prop["start"] <= t <= prop["end"]:
                note("missing-relay", f"Đạo cụ dẫn mắt {via} vắng mặt khi đổi vai.", b, t)
        elif via and via not in tl.get("paths", {}):
            note("missing-relay", f"Kiểm tra vật hoặc đường dẫn mắt {via} khi đổi vai.", b, t)
        if kind in ("relay", "handoff", "gaze"):
            left = windows.get(a["id"], [(a["enter"], a["exit"])])
            right = windows.get(b["id"], [(b["enter"], b["exit"])])
            if not any(min(y, v) - max(x, u) >= frame - 1e-9 for x, y in left for u, v in right):
                note("no-overlap", "Hai vai không cùng hiện diện đủ một khung. Kiểm tra điểm dẫn mắt.", b, t)


def _visibility(tl, events, props, note):
    """Check the same conditions as stageProps at contacts and handoffs."""
    states = tl.get("story", {}).get("states", [])
    initial = tl.get("story", {}).get("initial", {})
    def check(name, t, event):
        prop = props.get(name)
        if not prop or prop.get("kind") == "custom":
            return
        values = next((s["values"] for s in reversed(states) if s["at"] <= t), initial)
        if (t >= prop.get("hideAfter", math.inf)
                or any(k not in values or values[k] != v for k,v in prop.get("visibleIf", {}).items())):
            note("hidden-prop", f"{name} bị ẩn lúc chạm hoặc chuyển vai. Kiểm tra trạng thái.", event, t)

    index = {e["id"]:e for e in events}
    for e in events:
        if "contact" in e and "target" in e:
            check(e["target"], e["contact"], e)
    for link in tl.get("transitions", []):
        if link.get("via") and "at" in link:
            check(link["via"], link["at"], index.get(link.get("to")))


def _families(tl, note):
    for name, family in tl.get("direction", {}).get("families", {}).items():
        palette = family.get("palette", {})
        if not palette:
            note("family-palette", f"Gia đình {name} cần một nét màu chung dễ thấy ở cảnh trung.")
        profiles = family["members"]
        for actor, profile in profiles.items():
            missing = [k for k in ("role", "age", "styling", "temperament") if not profile.get(k)]
            if missing:
                note("family-profile", f"Bổ sung cho {actor} trong gia đình {name} · {', '.join(missing)}.")
            for field, color in palette.items():
                actual = tl["cast"][actor].get(field)
                if str(actual).lower() != color.lower():
                    note("family-color", f"{actor} dùng {field} {actual}, khác màu chung {color} của {name}. "
                         "Kiểm tra nét tương đồng và giữ màu đã duyệt.")
        for field in ("styling", "temperament"):
            values = {p.get(field, "").casefold().strip() for p in profiles.values()}
            if len(values) == 1 and "" not in values:
                note("family-contrast", f"Gia đình {name} có cùng {field}. Kiểm tra sự khác biệt theo tuổi và vai.")


def review(tl):
    """Return chronologically ordered findings. Only runtime contradictions are errors."""
    findings = []

    def note(code, message, e=None, at=None, level="warning"):
        result = dict(code=code, severity=level, message=message)
        if e:
            result["event"] = e["id"]
            if at is None:
                at = e["start"]
        if at is not None:
            result["at"] = at
        findings.append(result)

    events = sorted(tl.get("story", {}).get("events", []), key=lambda e: e["start"])
    props = {p["id"]: p for p in tl.get("props", [])}
    review_safety(tl, note)
    _clues(events, note)
    _families(tl, note)
    _story(tl, events, note)
    windows = _tracks(tl, events, props, note)
    _joins(tl, events, windows, props, note)
    _visibility(tl, events, props, note)
    _camera(tl, note)
    return sorted(findings, key=lambda f: f.get("at", -1))


def _clues(events, note):
    """A later candidate must satisfy every clue the child has already learned."""
    known = {}
    for e in events:
        if "clue" not in e:
            continue
        clue = e["clue"]
        if not isinstance(clue, dict) or not all(isinstance(clue.get(k), str) and clue[k].strip()
                for k in ("key", "value")) or not isinstance(clue.get("candidate"), dict):
            note("clue-format", "Manh mối cần key, value và candidate.", e, level="error")
            continue
        candidate = clue["candidate"]
        for key, value in known.items():
            if candidate.get(key) != value:
                note("clue-continuity", f"Ứng viên bỏ mất dấu hiệu đã biết · {key} = {value}.", e)
        if clue["key"] not in candidate:
            note("clue-invisible", f"Chưa có thuộc tính {clue['key']} để so sánh.", e)
        if clue["key"] in known and known[clue["key"]] != clue["value"]:
            note("clue-conflict", f"Thuộc tính {clue['key']} trái với manh mối trước.", e)
        if not e.get("detail") and e.get("framing") != "close":
            note("clue-framing", "Xem cận chi tiết hoặc dẫn mắt đến manh mối bằng cử chỉ.", e, level="info")
        known[clue["key"]] = clue["value"]
