"""Resolve proportions independently of camera, stage height and story IDs."""


def profiles(tl):
    result = {}
    # Older timeline-only tools use a list of cast names as metadata.
    if not isinstance(tl.get("cast"), dict):
        return result
    for key, actor in tl.get("cast", {}).items():
        if not isinstance(actor, dict):
            continue
        kind = actor.get("kind")
        person = kind in ("child", "fox", "rabbit")
        pet = kind in ("cat", "mouse")
        pinned = "assetId" in actor
        age = actor.get("ageBand")
        safety = (tl.get("direction") or {}).get("safety")
        if age in (None, "unknown") and isinstance(safety, dict) and isinstance(safety.get("ages"), dict):
            age = safety["ages"].get(key)
        default = "upright" if person and not pinned else "natural"
        if pet and pinned:
            default = "auto"
        posture = actor.get("posture", default)
        if posture not in ("upright", "natural", "auto"):
            raise ValueError(f"{key}.posture must be upright, auto or natural")
        if posture == "auto" and not (pet and pinned):
            posture = default
        if posture == "upright" and not ((person and not pinned) or (pet and (pinned or actor.get('style') != 'rig'))):
            raise ValueError(f"{key} needs a compatible upright drawing")
        if posture == "natural":
            if "headShare" in actor:
                raise ValueError(f"{key}.headShare requires an upright drawing")
            result[key] = dict(posture=posture)
            continue
        share = actor.get("headShare", (.48 if person else .50) if age == "adult" else (.51 if person else .54))
        if type(share) not in (int, float) or not .45 <= share <= .58:
            raise ValueError(f"{key}.headShare must be between 0.45 and 0.58 for the upright template")
        result[key] = dict(posture=posture, headShare=share)
    return result
