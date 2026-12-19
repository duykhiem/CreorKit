# kid_mv · Hoạt hình thiếu nhi theo nhạc

Dựng bằng Node, Three.js và FFmpeg. Đọc [hướng dẫn agent](AGENTS.md) trước khi làm video thật. Các lệnh sau chạy từ gốc CreorKit, trừ nơi có ghi khác. Windows dùng `py -3` nếu cần. Yêu cầu Node 22 trở lên và Python 3.10 trở lên.

## Chuẩn bị riêng cho MV

```powershell
npm ci --prefix kid_mv/kit
python -m venv kid_mv/kit/.venv-music
$py = (Resolve-Path kid_mv/kit/.venv-music/Scripts/python.exe).Path
& $py -m pip install -r kid_mv/kit/requirements-music.txt
& $py -B kid_mv/tools/new_video.py ten-bai --channel "Tên đã xác nhận" --audio bai-hat.wav --lyrics loi.lrc --director
```

Trên macOS/Linux dùng `kid_mv/kit/.venv-music/bin/python`. Đặt FFmpeg trong PATH hoặc dùng biến `FFMPEG`. Lệnh nhập chỉ tạo bản nháp. Đọc [Director](docs/director/README.md) và [an toàn trẻ em](docs/safety.md). Lời điều khiển hành động. Chỉ [nguồn âm đã xác nhận](docs/kids-lyrics.md) điều khiển miệng.

## Chọn nhân vật và kiểm tra

```powershell
node kid_mv/tools/characters.mjs list "mèo mẹ"
node kid_mv/tools/characters.mjs verify
Set-Location videos/ten-bai
& $py -B ../../kid_mv/kit/music_timeline.py
# Khi đã chọn assetId và assetVersion cho các vai
node ../../kid_mv/tools/characters.mjs lock .
node ../../kid_mv/kit/kids_qa.mjs --strict
node ../../kid_mv/kit/render.mjs still 0 mo-dau.png
```

Xem [hồ sơ và quy tắc giữ hình](docs/characters/README.md). Khi dùng mẫu dựng sẵn không có assetId có thể bỏ qua bước khóa. Dựng thêm hai ảnh biểu cảm và hành động theo giây thực của bài. Sau khi duyệt mới dùng `sh ../../kid_mv/kit/build.sh picture.mp4` trong Git Bash và [ghép âm thanh](docs/kids-mux.md) khi cần.

Sau khi đã biên dịch timeline và duyệt hình, có thể chạy trực tiếp `node ../../kid_mv/kit/render.mjs video picture.mp4` trong PowerShell. Bộ dựng tự chọn GPU hoặc CPU và mặc định giữ chất lượng libx264. Xem [cách chọn thiết bị và kiểm tra chất lượng](docs/kids-playback.md#thiết-bị-và-dựng-song-song) cùng [kết quả đo](docs/render-benchmark.md).

## Chỉ mục

| Công việc | Tài liệu |
|---|---|
| Nhập bản thu, lời và xử lý thời gian | [Nhạc](docs/kids-music.md) · [Lời và nguồn âm](docs/kids-lyrics.md) |
| Hướng dẫn tổng quan và mẫu | [Dựng MV](docs/kids-mv.md) · [Phong cách](docs/kids-style.md) · [Mẫu thử an toàn và khẩu hình](examples/safe-dialogue/README.md) |
| Vẽ nhân vật | [Dáng vẽ](docs/kids-cels.md) · [Động vật](docs/kids-animals.md) · [Nhân vật](docs/kids-character.md) |
| Kể chuyện và dựng cảnh | [Sự kiện](docs/kids-story.md) · [Chuyển cảnh](docs/kids-world.md) · [Diễn hoạt](docs/kids-animation.md) |
| Xuất hình | [Phát lại](docs/kids-playback.md) · [Ghép nhạc](docs/kids-mux.md) |
| Nghiên cứu | [Công cụ mở](docs/kids-opensource.md) |

Kiểm thử từ thư mục `kid_mv` bằng Python của engine với `python -B -m unittest discover -s kit/test` và `node --test "kit/test/*.test.mjs"`. Giữ các gói cài, tài sản riêng và video ngoài Git.
