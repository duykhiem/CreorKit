"""Stage a sequence of authored actions in a shared, horizontally scrolling world.

Units are those of kit/web/kids, +x right, +y down, times in song seconds.
The caller owns text, beat selection, semantics and visual asset design.
"""
from copy import deepcopy
from itertools import pairwise
import math

MOBILE = {"walk", "run", "fly", "swim"}
AIR = {"fly", "hover"}
TALK = {"sing", "roar", "crow", "yawn"}
CONTACT = {"eat", "paw", "hover"}
SIZES = {"wide": .31, "handoff": .29, "action": .425, "medium": .55, "close": .715}
TRANSITIONS = {"auto", "relay", "handoff", "reveal", "follow", "gaze", "cut", "hold"}
# Approximate height of an exposed drawing before applying scale.
HEIGHT = {"child": 465, "rabbit": 565, "fox": 460, "bird": 325, "rooster": 365,
          "bee": 300, "pig": 320, "mouse": 330, "duck": 340, "cat": 350, "dinosaur": 350}
FLOOR = 690


def _num(x):
    return type(x) in (int, float) and math.isfinite(x)


def _layout(events, cast, duration, perspective=None):
    """Keep seats in screen order. Never use a process-dependent hash for positions."""
    if not events or not _num(duration) or duration <= 0:
        raise ValueError("Expected story beats and a positive duration")
    location, end, edge, seen = "meadow", 0, 0, set()
    anchors, seats, plans = {}, {}, []
    for i, e in enumerate(events):
        a, b = e.get("start"), e.get("end")
        if not (_num(a) and _num(b) and end <= a < b <= duration):
            raise ValueError(f"beat {i}: expected ordered, non-overlapping times within song")
        for k in ("actor", "action", "id", "target", "location"):
            if k in ("target", "location") and k not in e:
                continue
            if not isinstance(e.get(k), str) or not e[k].strip():
                raise ValueError(f"beat {i}: invalid {k}")
        if e["id"] in seen or e["actor"] not in cast:
            raise ValueError(f"beat {i}: duplicate id or unknown actor")
        seen.add(e["id"])
        if e.get("transition", "auto") not in TRANSITIONS:
            raise ValueError(f"beat {i}: unknown transition")
        if not _num(e.get("facing", 1)) or e.get("facing", 1) not in (-1, 1):
            raise ValueError(f"beat {i}: facing must be 1 or -1")
        if "contact" in e and (not _num(e["contact"]) or not a <= e["contact"] < b):
            raise ValueError(f"beat {i}: contact must lie inside the action")
        actor, action = e["actor"], e["action"]
        kind = cast[actor]["kind"]
        if kind not in HEIGHT:
            raise ValueError(f"beat {i}: unsupported kind {kind}")
        scale = cast[actor].get("scale", {"bee": .62, "bird": .7, "mouse": .72,
                                          "child": .8, "rabbit": .7, "fox": .8}.get(kind, .91))
        if not _num(scale) or scale <= 0:
            raise ValueError(f"beat {i}: invalid scale")
        framing = "wide" if action in MOBILE else "medium" if action in TALK else "action"
        quick = b-a < 1.25 and "height" not in e and "framing" not in e
        if quick:
            framing = "wide"
        frame = e.setdefault("framing", framing)
        if "detail" in e:
            # A normalized face or prop insert, relative to the character's feet.
            detail = e["detail"]
            if (not isinstance(detail, dict)
                    or not all(_num(detail.get(k)) for k in ("x", "y", "ratio"))
                    or abs(detail["x"]) > .5 or not 0 <= detail["y"] <= 1
                    or not 1 <= detail["ratio"] <= 2.5):
                raise ValueError(f"beat {i}: detail needs x [-.5,.5], y [0,1] and ratio [1,2.5]")
            quick = False
            frame = e["framing"] = "close"
        if frame not in SIZES:
            raise ValueError(f"beat {i}: invalid framing")
        ratio = e.setdefault("height", SIZES[frame])
        if not _num(ratio) or not 0 < ratio <= 1:
            raise ValueError(f"beat {i}: height should be a fraction of the screen height")
        if e.get("target") and action in CONTACT:
            e.setdefault("contact", a + (b-a)*.6)
        location = e.setdefault("location", location)
        if location not in anchors:
            edge += 800 if not anchors else 960
            anchors[location] = [edge, FLOOR]
        seat = (location, actor)
        if seat not in seats:
            if any(loc == location for loc, _ in seats):
                # A new character entering an existing location gets the next free spot.
                edge += 585
                seats[seat] = edge
            else:
                seats[seat] = anchors[location][0]
        x = seats[seat]
        flying = action in AIR or kind == "bee"
        y = 453 if flying else FLOOR
        h = HEIGHT[kind]*scale
        size = (perspective or {}).get("actors", {}).get(actor)
        if size:
            # Frame using the near plane. Zooming in on a distant actor would
            # cancel the approach. The stage projects each pose from its feet.
            h = size["height"]
            scale = h / HEIGHT[kind]
            if "ground" in size:
                y = perspective["nearY"]
        span = (b-a)*125 if action in MOBILE else 0
        if action == "hover":
            span = min(100, (b-a)*46)
        if e.get("contact") == a:
            span = 0
        plans.append(dict(e=e, seat=seat, x=x, to=x, y=y, h=h, scale=scale, quick=quick,
                          travel=span*e.get("facing", 1),
                          zoom=min(2.6, max(.74, 900*ratio/h)), kind=kind))
        end = b
    # Share the travel budget among consecutive steps instead of reaching the
    # edge on the first lyric and then walking in place for the rest of the run.
    for a, b in pairwise(reversed(plans)):
        if a["seat"] == b["seat"] and a["travel"]*b["travel"] > 0:
            b["remaining"] = b["travel"] + a.get("remaining", a["travel"])
    for i, p in enumerate(plans):
        if i and p["seat"] == plans[i-1]["seat"]:
            p["x"] = plans[i-1]["to"]
        span = p["travel"]
        remaining = p.get("remaining", span)
        if span:
            limit = seats[p["seat"]] + math.copysign(210, span)
            span *= min(1, (limit-p["x"])/remaining)
        p["to"] = p["x"]+span
    return anchors, plans


def _link(left, right):
    prev, cur = left["e"], right["e"]
    same = prev["actor"] == cur["actor"]
    different = prev["location"] != cur["location"]
    delta = right["x"]-left["to"]
    mode = cur.get("transition", "auto")
    if mode == "auto":
        if abs(delta) > 1520 or (same and different):
            mode = "cut"
        elif same:
            mode = "follow" if cur["action"] in MOBILE or prev["action"] in MOBILE else "hold"
        elif prev.get("target") and (prev["action"] == "paw" or prev["target"] == cur.get("target")):
            mode = "relay"
        elif cur["action"] in MOBILE or prev["action"] in MOBILE:
            mode = "follow"
        elif different:
            mode = "reveal"
        elif prev["action"] in {"point", "listen", "wave"} or cur["action"] in TALK:
            mode = "gaze"
        else:
            mode = "handoff"
    if mode == "relay" and not prev.get("target"):
        raise ValueError(f"{cur['id']}: relay needs a target on the previous beat")
    if mode == "hold" and not same:
        raise ValueError(f"{cur['id']}: hold needs the same actor")
    if same and different and mode != "cut":
        raise ValueError(f"{cur['id']}: use cut when a single actor changes location")
    cur["transition"] = mode
    at = cur["start"]
    lead = min(1.65, .38*(prev["end"]-prev["start"]))
    tail = min(1.65, .38*(cur["end"]-cur["start"]))
    start, end = prev["end"]-lead, at+tail
    if mode == "cut":
        start = end = at
    return {"from": prev["id"], "to": cur["id"], "type": mode, "at": at,
            "start": start, "end": end, "via": prev["target"] if mode == "relay" else None}


def _windows(plans, links, duration):
    # Keep the whole cast for each continuous take. A stationary listener can
    # react on the edge of the frame without popping in or out on the cut.
    first = 0
    for i, link in enumerate([*links, {"type": "cut", "at": duration}]):
        if link["type"] != "cut":
            continue
        left = links[first-1]["at"] if first else 0
        right = link["at"]
        last = {}
        for p in plans[first:i+1]:
            e = p["e"]
            prev = last.get(e["actor"])
            if prev:
                previous = prev["e"]
                shared = previous["location"] == e["location"]
                if shared:
                    join = e.get("enter", previous.get("exit", e["start"]))
                    previous.setdefault("exit", join)
                    e.setdefault("enter", join)
                    if p["x"] == p["to"]:
                        p["to"] = prev["to"]
                    p["x"], p["fromY"] = prev["to"], prev["y"]
                else:
                    # Leave a genuine off-stage interval between distant
                    # appearances. The character must not cross the panorama
                    # in one frame even when both marks are outside the view.
                    rest = e["start"]-previous["end"]
                    previous.setdefault("exit", previous["end"]+.4*rest)
                    e.setdefault("enter", e["start"]-.4*rest)
                    if (_num(previous["exit"]) and _num(e["enter"]) and
                            previous["exit"] >= e["enter"]):
                        raise ValueError(f"{e['id']}: leave time off stage or use cut")
            else:
                e.setdefault("enter", left)
            last[e["actor"]] = p
        for p in last.values():
            p["e"].setdefault("exit", right)
        first = i+1
    occupied = {}
    for p in plans:
        e = p["e"]
        if not (_num(e["enter"]) and _num(e["exit"]) and
                0 <= e["enter"] <= e["start"] < e["end"] <= e["exit"] <= duration):
            raise ValueError(f"{e['id']}: expected enter <= start < end <= exit")
        if occupied.get(e["actor"], 0) > e["enter"]:
            raise ValueError(f"{e['id']}: same actor overlaps")
        occupied[e["actor"]] = e["exit"]


def _position(plan):
    e = plan["e"]
    a, b = e["start"], e["end"]
    x, y, scale = plan["x"], plan["y"], plan["scale"]
    end = e.get("contact", b)
    y0 = plan.get("fromY", y)
    if end <= a or (x == plan["to"] and y == y0):
        return [[a, x, y, scale]]
    keys = [[a, x, y0, scale]]
    if e["action"] in AIR and y0 == y:
        keys.append([(a+end)*.5, (x+plan["to"])*.5, y-72, scale])
    keys.append([end, plan["to"], y, scale])
    return keys



def _direct(plans, links):
    tracks = []
    for i, p in enumerate(plans):
        e = p["e"]
        incoming = i > 0 and links[i-1]["type"] != "cut"
        outgoing = i < len(links) and links[i]["type"] != "cut"
        dx = p["to"] - p["x"]
        if not dx and incoming and (not outgoing or links[i-1]["type"] == "relay"):
            dx = plans[i-1]["to"] - p["x"]
        if not dx and outgoing:
            dx = plans[i+1]["x"] - p["to"]
        if not dx and incoming:
            dx = plans[i-1]["to"] - p["x"]
        d = p["dir"] = e.get("facing", -1 if dx < 0 else 1)
        mood = {"listen": "curious", "dance": "joy", "sleep": "sleep",
                "run": "determined", "hop": "joy", "paw": "curious"}.get(e["action"], "smile")
        pose = {"view": e.get("view", "threeQuarter"), "mood": e.get("mood", mood)}
        if p["kind"] in ("child", "fox", "rabbit"):
            pose["flip"] = d == -1
        else:
            pose["facing"] = d
        track = {"event": e["id"], "pose": pose, "path": _position(p)}
        if e.get("target"):
            track["aim"] = e["target"]
        elif outgoing and links[i]["type"] == "gaze" and plans[i+1]["e"]["actor"] != e["actor"]:
            # Start looking before the camera pan. Never snap the body across the axis.
            nxt = plans[i+1]
            pan = links[i]["start"]
            lead = min(.24, (pan-e["start"])*.6)
            track["aim"] = [[pan-lead, p["to"], p["y"]-235*p["scale"]],
                            [pan, nxt["x"], nxt["y"]-.7*nxt["h"]]]
        elif dx:
            pose["lookX"] = d*.8
        tracks.append(track)
    return tracks


def _anchor(p):
    """Approximate a point on the cel silhouette. Named joints require visual QA."""
    e = p["e"]
    dx, dy = (210, 45)
    if "contact" in e:
        dx, dy = {"eat": (102, 62), "paw": (143, 52),
                  "hover": (113, 94)}.get(e["action"], (130, 132))
    return [p["to"] + p["dir"]*dx*p["scale"], p["y"] - dy*p["scale"]]


def _props(plans, links):
    keys, props = {}, {}
    for i, p in enumerate(plans):
        e = p["e"]
        name = e.get("target")
        if not name:
            continue
        lead = max(e["enter"], e["start"]-.5)
        tail = min(e["exit"], e["end"]+.5)
        prop = props.setdefault(name, dict(id=name, kind=name, path=name, start=lead,
                                           end=tail, scale=1))
        prop["end"] = tail
        path = keys.setdefault(name, {})
        anchor = _anchor(p)
        carried = i and links[i-1]["via"] == name
        t = e.get("contact", links[i-1]["end"] if carried else e["start"])
        if not path or max(path) < lead:
            path[lead] = anchor
        path[t] = anchor
        if i == len(links) or links[i]["type"] != "relay":
            path[e["end"]] = anchor
            continue
        link, receiver = links[i], plans[i+1]
        r = receiver["e"]
        if name == r.get("target"):
            dest = _anchor(receiver)
            stop = min(link["end"], r.get("contact", link["end"]))
        else:
            sign = -1 if receiver["x"] > p["to"] else 1
            dest = [receiver["x"] + sign*157*receiver["scale"], receiver["y"]-70]
            stop = link["end"]
        begin = max(t, link["start"])
        path[begin] = anchor
        path[(begin+stop)/2] = [(anchor[0]+dest[0])/2, min(anchor[1], dest[1])-100]
        path[stop] = dest
        prop["end"] = max(tail, r["end"])
    return {name: [[t, *path[t]] for t in sorted(path)] for name, path in keys.items()}, list(props.values())


def _two_shot(a, b, mode):
    x, dest = a["to"], b["x"]
    high = min(p["y"]-p["h"] for p in (a, b))
    low = max(a["y"], b["y"])
    size = max(a["h"], b["h"])
    # Leave extra breathing room above a flying prop and toward a new setting.
    bias = {"gaze": .55, "reveal": .46}.get(mode, .5)
    ratio = .28 if mode == "reveal" else .33
    zoom = min(ratio*900/size, 1300/(abs(dest-x)+size*1.4), 690/(low-high))
    return (x+(dest-x)*bias, (low+high)/2 - (30 if mode == "relay" else 0), zoom)


def _camera(plans, links):
    """Bookend a handoff by held frames. Lock on a quick exchange to avoid ping-pong."""
    def center(p):
        if "detail" in p["e"]:
            detail = p["e"]["detail"]
            return ((p["x"]+p["to"])/2 + p["dir"]*p["h"]*detail["x"],
                    p["y"]-p["h"]*detail["y"], 900*detail["ratio"]/p["h"])
        return ((p["x"]+p["to"])/2 + p["dir"]*(78 if p["e"].get("target") else 0),
                p["y"]-p["h"]/2-12, p["zoom"])

    centers = [center(p) for p in plans]
    bridges = []
    for i, link in enumerate(links):
        a, b = plans[i], plans[i+1]
        mode = link["type"]
        if mode == "cut" or a["seat"] == b["seat"]:
            bridges.append(None)
            continue
        short = [a["quick"], b["quick"]]
        bridge = _two_shot(a, b, "handoff" if any(short) else mode)
        for j, lock in enumerate(short):
            if lock:
                centers[i+j] = bridge
        bridges.append(bridge)
    # Follow sustained travel. A short call and response can keep a single
    # two-shot. Let the moving subject lead the pan a little.
    starts, ends = list(centers), list(centers)
    for i, p in enumerate(plans):
        dx = p["to"] - p["x"]
        if dx and p["e"]["end"]-p["e"]["start"] >= 1.25:
            x, y, z = centers[i]
            starts[i] = x-.20*dx, y, z
            ends[i] = x+.42*dx, y, z

    camera = []
    def key(at, frame, cut=False):
        x, y, zoom = frame
        camera.append(dict(at=at, x=x, y=y, zoom=zoom))
        if cut:
            camera[-1]["cut"] = True

    key(0, starts[0])
    for i, link in enumerate(links):
        if link["type"] == "cut":
            if starts[i] != ends[i]:
                key((plans[i]["e"]["start"]+link["at"])*.5, ends[i])
            key(link["at"], starts[i+1], True)
            continue
        key(link["start"], ends[i])
        if bridges[i] is not None:
            key(link["at"], bridges[i])
        key(link["end"], starts[i+1])
    if starts[-1] != ends[-1]:
        key(plans[-1]["e"]["end"], ends[-1])
    return camera


def block(beats, cast, duration, *, seed=1, perspective=None):
    """Compile normalized, non-overlapping beats without editing the source plan."""
    events = deepcopy(list(beats))
    anchors, plans = _layout(events, cast, duration, perspective)
    if events[0].get("transition", "auto") == "auto":
        events[0]["transition"] = "handoff"
    links = [_link(a, b) for a, b in pairwise(plans)]
    _windows(plans, links, duration)
    performances = _direct(plans, links)
    paths, props = _props(plans, links)
    world = {"camera": _camera(plans, links), "anchors": anchors, "landscape": {"seed": seed}}
    return dict(events=events, world=world, performances=performances,
                paths=paths, props=props, transitions=links)
