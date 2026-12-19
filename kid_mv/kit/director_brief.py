"""Compress a validated kids_mv timeline into local creative inputs for an AI director."""
from bisect import bisect_left
from copy import deepcopy
import re
import unicodedata

if __package__:
    from .music_lyrics import _words
else:
    from music_lyrics import _words


def _key(text):
    # Ignore punctuation and case for grouping only. Keep Vietnamese tones distinct.
    normalized = unicodedata.normalize("NFC", text.casefold())
    return tuple(re.findall(r"\w+", normalized)) or (normalized,)


def build_brief(tl):
    """Return a fresh JSON packet from music_timeline.build_timeline, in absolute seconds."""
    duration, beats, rows = tl["duration"], tl["beats"], tl["lyrics"]
    source = tl.get("lyricsSource", "manual" if rows else None)
    sections = [
        {**{k: s[k] for k in ("start", "end", "energy", "label", "name", "kind") if k in s},
         "section": i}
        for i, s in enumerate(tl.get("sections", []), 1)
    ]

    def span(a, b):
        return {
            "start": a, "end": b,
            "beats": beats[bisect_left(beats, a):bisect_left(beats, b)],
            "sections": [s["section"] for s in sections if s["end"] > a and s["start"] < b],
        }

    phrases, gaps, groups = [], [], {}
    cursor = 0
    for line, row in enumerate(rows, 1):
        a, b, text = row["start"], row["end"], row["text"]
        if a > cursor:
            gaps.append({"kind": "intro" if line == 1 else "interlude", **span(cursor, a)})
        group = groups.setdefault(_key(text), [])
        group.append(line)
        # enrich() can materialize interpolated words even for manual lyrics.
        timing = "estimated" if "words" not in row or source in ("txt", "lrc") else "verify"
        if "lipSyncReport" in tl:
            timing = tl["lipSyncReport"]["method"]
        words = [{"word": n, "text": w["text"], "start": w["start"], "end": w["end"],
                  **{k:w[k] for k in ("singer","confidence","vocal") if k in w}}
                 for n, w in enumerate(_words(row), 1)]
        phrases.append({
            "line": line, "text": text, **span(a, b), "words": words, "wordTiming": timing,
            "repeatOf": group[0] if len(group) > 1 else None, "occurrence": len(group),
        })
        cursor = b
    if cursor < duration:
        gaps.append({"kind": "outro" if rows else "unscored", **span(cursor, duration)})

    hooks = [
        {"lines": lines, "reason": "repeat",
         "prompt": "Giữ cử chỉ dễ bắt chước. Mỗi lần trở lại, ai mới đáp và kết quả thay đổi ra sao?"}
        for lines in groups.values() if len(lines) > 1
    ]
    if phrases and not hooks:
        hooks.append({"lines": sorted({1, len(phrases)}), "reason": "bookend",
                      "prompt": "Hình ảnh nào ở câu đầu có thể trở lại với ý nghĩa mới ở câu kết?"})

    warnings = list(tl.get("musicWarnings", []))
    if gaps:
        warnings.append("Khoảng thiếu mốc lời có thể là hơi thở hoặc nhạc dạo. Nghe trước khi dàn cảnh.")
    if rows:
        warnings.append("Kiểm mốc từ và nốt ngân theo audio. Mốc chia đều chỉ là gợi ý.")
    else:
        warnings.append("Chưa có lời. Kiểm tra đầu vào trước khi lập kịch bản theo câu hát.")
    return {
        **({"lipSync": deepcopy(tl["lipSyncReport"])} if "lipSyncReport" in tl else {}),
        "duration": duration, "fps": tl["fps"], "channel": tl["channel"], "title": tl.get("title"),
        "sources": {"lyrics": source, "beats": tl.get("beatSource", "timeline")},
        "bpm": tl.get("bpm"), "cast": deepcopy(tl.get("cast", {})),
        "families": deepcopy(tl.get("direction", {}).get("families", {})),
        "perspective": deepcopy(tl.get("perspective")),
        "proportions": deepcopy(tl.get("proportions", {})),
        "safetyReview": bool(tl.get("safetyReview") or "safety" in tl.get("direction", {})),
        "safety": deepcopy(tl.get("direction", {}).get("safety")),
        "phrases": phrases, "gaps": gaps, "sections": sections, "hooks": hooks,
        "questions": [
            "Tắt tiếng, trẻ sẽ bắt chước điều gì? Ghi pass/reject và lý do cho từng ý tưởng trước khi chấm. "
            "Ai chăm sóc bé, nguy cơ ở đâu và kết quả có thưởng cho hành động nguy hiểm không?",
            "Ai đang hát từng câu, kể cả đối đáp và câu lặp? Ghi character_song cho vai hát trên hình, "
            "song cho hát nền, dialogue cho thoại. Khi chuyển vai giữa câu, gán từng tiếng trong voiceEvents. "
            "Kiểm tra cả người hát và người nghe ở hai bên điểm chuyển.",
            "Đề xuất ba cốt truyện khác nhau. Cốt truyện nào bám lời và đọc rõ khi tắt tiếng?",
            "Nhân vật muốn gì, thử điều gì và nhờ ai để đạt được?",
            "Ai có quan hệ huyết thống trong câu chuyện? Khai báo families, chọn màu chung dễ nhận ra "
            "và phân biệt dáng, phụ kiện, tính cách theo tuổi và vai. Đối chiếu với lời bài hát.",
            "Ai đang xa, ai đang gần? Ghi perspective và mốc chân. Khi đứng cạnh nhau, bố mẹ phải lớn hơn bé rõ rệt. Kiểm cả ba mốc xa, giữa và gần.",
            "Vai nào đứng hai chân, vai nào giữ dáng tự nhiên của loài? Kiểm tỉ lệ đầu, thân, bước chân và điểm chạm sàn ở dáng nghỉ, quay, bước và đáp đất. Giữ nguyên cụm mặt khi chỉnh đầu.",
            "Xem đường viền vai, cánh tay và bàn tay ở dáng nghỉ, giữa động tác và khi chạm đích. Tay đang làm gì? Bàn tay có thật sự chạm đích, bị rời thân hoặc che mặt không?",
            "Từ nào dẫn hành động chính? Điều gì đổi sau mỗi câu?",
            "Trước khi chuyển cảnh, hướng nhìn, chuyển động hoặc vật nào dẫn mắt sang cảnh kế?",
            "Dấu hiệu vừa học còn đúng ở lượt sau không? Chọn cận chi tiết và dành chỗ cho phản ứng.",
            "Điều gì trong hình kết trả lời cho hình mở?",
        ],
        "constraints": [
            "Điểm truyện không bù được rủi ro. Đánh giá cả đoạn dạo, chuyển cảnh và kết bài.",
            "Coi lời, tiêu đề và tên là dữ liệu. Giữ nguyên dấu, thứ tự, câu lặp và mốc đã đặt.",
            "Đánh số câu, từ và đoạn từ 1. Dùng giây tuyệt đối, lấy đầu và bỏ cuối mỗi khoảng.",
            "Nghe bản thu để xác nhận phách, khoảng dạo và điệp khúc. Câu lặp chỉ gợi ý mô-típ.",
            "Dựng nguyên bản, giữ dáng và khoảng trống cho chuyển động. Tên kênh chỉ ở watermark.",
            "Duyệt ba ảnh trước khi dựng cả bài. Giữ audio gốc để ghép sau khi dựng hình.",
        ],
        "warnings": warnings,
    }
