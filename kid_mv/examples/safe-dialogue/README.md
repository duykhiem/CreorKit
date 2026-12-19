# Thử giọng và an toàn trong bốn giây

Mẫu kiểm kỹ thuật dùng hai vai và mốc nguồn âm giả lập. Không có bản thu, bộ dựng xuất hình im lặng với watermark TEST. Đây là mẫu của kit, không dùng tài sản riêng của kênh.

Từ gốc repo, tạo thư mục thử mới rồi chạy các lệnh PowerShell sau. Cần FFmpeg và các phụ thuộc của kid_mv.

```powershell
$py = (Resolve-Path kid_mv/kit/.venv-music/Scripts/python.exe).Path
New-Item -ItemType Directory videos/thu-doi-thoai
Copy-Item kid_mv/examples/safe-dialogue/* videos/thu-doi-thoai
Set-Location videos/thu-doi-thoai
& $py -B ../../kid_mv/kit/music_timeline.py
node ../../kid_mv/kit/kids_qa.mjs --strict
node ../../kid_mv/kit/render.mjs video thu.mp4
```

Nếu dùng Python khác, đặt `$py` thành đường dẫn tới môi trường có các gói phân tích nhạc.

| Giây | Nguồn giả lập | Kết quả mong đợi |
|---|---|---|
| 0,2–1,5 | Giọng ca sĩ hát “Meo meo” | Cả hai giữ nét nghỉ |
| 1,62–1,86 | Tiếng gọi riêng của mèo con | Chỉ mèo con phát âm |
| 2,4–3,4 | Mẹ nói “Mẹ đây” | Chỉ mẹ phát âm, nghỉ giữa hai từ |

Đọc `lip-sync.json` để kiểm ba sự kiện âm. Trong `kids-qa.json`, cả hai ID phải xuất hiện ở `safety.actors`. Thử đổi `selected` thành `leave` trong bản sao. Khi chạy lại, Director phải báo `safety-veto` dù điểm truyện cao. Chọn lại phương án đạt, biên dịch và kiểm tra lại trước khi dựng.
