"""Editorial safety gate. Declarations are checked against the actual stage by kids_qa."""
import math
import re

AGES = {"preschool", "child", "adult", "unknown"}
HAZARDS = {"water", "boat", "road", "height", "fire", "electricity", "medicine",
           "choking", "stranger", "separation", "other", "jump_over_water", "leaving_alone"}
RISK_WORDS = re.compile(
    r"\b(thuyền|tàu thủy|nhảy qua nước|một mình|bờ sông|hồ bơi|leo mái|băng qua đường|"
    r"rời nhà|ra đường|trên cao|ổ điện|bật lửa|bếp nóng|uống thuốc|người lạ|"
    r"boat|alone|pool|traffic|fire)\b", re.IGNORECASE)


def scaffold(tl, plan):
    """Seed only new drafts. Never infer that an idea has passed."""
    for pitch in plan["pitches"]:
        pitch["safety"] = {"decision": "pending", "reason": ""}
    ages = {actor: spec.get("ageBand", "child" if spec["kind"] == "child" else "unknown")
            for actor, spec in {**tl["cast"], **plan.get("cast", {})}.items()}
    plan["safety"] = {"ages": ages, "spans": [
        {"start": 0, "end": tl["duration"], "actors": list(ages), "hazards": [],
         "action": "", "outcome": ""}
    ]}


def _text(s):
    return isinstance(s, str) and bool(s.strip())


def _time(t):
    return type(t) in (int, float) and math.isfinite(t)


def _labels(seq):
    return isinstance(seq, list) and all(_text(s) for s in seq) and len(seq) == len(set(seq))


def review_safety(tl, note):
    d = tl.get("direction") or {}
    enabled = tl.get("safetyReview") or "safety" in d
    if not enabled:
        # Preserve the old schema while surfacing potentially dangerous projects.
        if d and RISK_WORDS.search(" ".join(str(d.get(k, "")) for k in ("title","premise","setup","payoff"))):
            note("safety-legacy", "Bản cũ có dấu hiệu cần xem lại nguy cơ. Bổ sung safety trước khi dựng lại.")
        return

    def flag(code, message, at=None):
        note("safety-"+code, message, at=at, level="warning" if d.get("draft", True) else "error")

    pitches = d.get("pitches", [])
    if len(pitches) != 3 or not d.get("selected"):
        flag("pitches", "Kiểm tra an toàn riêng cho ba ý tưởng rồi chọn một ý tưởng đạt.")
    for pitch in pitches:
        check = pitch.get("safety")
        if (not isinstance(check, dict) or check.get("decision") not in ("pass", "reject")
                or not _text(check.get("reason"))):
            flag("pitch", f"{pitch['id']} cần quyết định pass/reject và lý do về hành vi trẻ có thể bắt chước.")
        elif pitch["id"] == d.get("selected") and check["decision"] != "pass":
            flag("veto", f"Ý tưởng {pitch['id']} đã bị loại vì rủi ro. Điểm cao không thay đổi quyết định.")

    safety = d.get("safety")
    if not isinstance(safety, dict) or not isinstance(safety.get("ages"), dict):
        flag("missing", "Khai báo safety.ages và safety.spans trong direction.json.")
        return
    cast, ages = tl["cast"], safety["ages"]
    for actor, age in ages.items():
        if actor not in cast or not isinstance(age, str) or age not in AGES:
            flag("age", f"Kiểm tra mã vai và nhóm tuổi của {actor}.")
            continue
        known = cast[actor].get("ageBand")
        if ((known in ("preschool", "child", "adult") and known != age)
                or (cast[actor]["kind"] == "child" and age == "adult")):
            flag("age-conflict", f"Tuổi {actor} mâu thuẫn với tạo hình. Không dùng vai trẻ làm người trông.")
    spans = safety.get("spans")
    if not isinstance(spans, list) or not spans:
        flag("spans", "Đánh giá toàn bộ bài kể cả nhạc dạo và chuyển cảnh.")
        return
    cursor = 0
    for i, s in enumerate(spans):
        if not isinstance(s, dict) or not all(_time(s.get(k)) for k in ("start", "end")):
            flag("time", f"safety.spans[{i}] cần start, end theo giây.")
            continue
        a, b = s["start"], s["end"]
        if abs(a-cursor)>1e-6 or not 0 <= a < b <= tl["duration"]:
            flag("coverage", "Khoảng an toàn phải liền mạch, đúng thứ tự và nằm trong bài.", cursor)
        cursor = b
        actors, hazards = s.get("actors"), s.get("hazards")
        if not _labels(actors) or not all(n in cast and n in ages for n in actors):
            flag("actors", "Liệt kê đúng các vai xuất hiện và nhóm tuổi, kể cả vai phụ.", a)
            continue
        if not _labels(hazards) or not set(hazards) <= HAZARDS:
            flag("hazards", "Khai báo hazards theo danh mục. Dùng [] khi đã xác nhận không có nguy cơ.", a)
            continue
        if not _text(s.get("action")) or not _text(s.get("outcome")):
            flag("action", "Ghi hành động trẻ có thể bắt chước và kết quả nhìn thấy được.", a)
        beats = [e for e in tl["story"]["events"] if e["start"] < b and e["end"] > a]
        if not {e["actor"] for e in beats} <= set(actors):
            flag("missing-role", "Khoảng an toàn bỏ sót nhân vật thực hiện hành động.", a)
        if any(e["action"] == "swim" for e in beats) and "water" not in hazards:
            flag("water", "Hành động bơi cần khai báo water và đánh giá giám sát.", a)
        if not hazards:
            prose = " ".join([str(s.get("action")), str(s.get("outcome"))] +
                             [str(e.get(k,"")) for e in beats for k in ("intention","result")])
            if RISK_WORDS.search(prose) and not _text(s.get("context")):
                flag("context", "Có tín hiệu rủi ro. Khai báo hazards hoặc giải thích bối cảnh vô hại trong context.", a)
            continue
        if not _text(s.get("mitigation")) or s.get("rewardsRisk") is not False:
            flag("mitigation", "Ghi cách ngăn bắt chước và xác nhận kết quả không thưởng cho hành động nguy hiểm.", a)
        if not actors or any(ages[n] not in ("child","adult","preschool") for n in actors):
            flag("unknown", "Cảnh có nguy cơ cần xác định tuổi từng vai và người chịu trách nhiệm.", a)
        children = [n for n in actors if ages[n] in ("child", "preschool")]
        if not children:
            continue
        if set(hazards) & {"jump_over_water", "leaving_alone"}:
            flag("unsafe-action", "Đổi hành động nhảy qua nước hoặc tự đi một mình của bé trước khi dựng.", a)
        caregiver = s.get("caregiver")
        if caregiver not in actors or ages.get(caregiver) != "adult" or s.get("attentive") is not True:
            flag("supervision", "Cần người chăm sóc trưởng thành có mặt, chú ý và đủ gần để giúp bé.", a)
        if "boat" in hazards:
            jackets = s.get("lifeJackets")
            if not _labels(jackets) or not set(children) <= set(jackets) <= set(actors):
                flag("boat", "Khai báo và kiểm hình áo phao cho từng trẻ trên thuyền.", a)
    concept = " ".join(str(d.get(k, "")) for k in ("title", "premise", "setup", "payoff"))
    if RISK_WORDS.search(concept) and not any(isinstance(s,dict) and (
            s.get("hazards") or _text(s.get("context"))) for s in spans):
        flag("concept", "Ý tưởng đã chọn có dấu hiệu nguy cơ chưa được đánh giá trong safety.spans.")
    if abs(cursor-tl["duration"]) > 1e-6:
        flag("coverage", "Khoảng kiểm tra còn thiếu phần cuối bài.", cursor)
