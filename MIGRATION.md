# Chuyển sang cấu trúc theo engine

Giữ nguyên thư mục `videos/<slug>/`. Trước khi nâng cấp một MV đang dùng, sao lưu cả dự án và bộ nhân vật, làm thử trên bản sao. Tên chuẩn từ nay là `kid_mv`. Lệnh tạo mới ở gốc ghi engine vào `creorkit.json`.

| Trước | Nay |
|---|---|
| `tools/new_video.py --mode kids_mv` | `tools/new_video.py --mode kid_mv` hoặc `kid_mv/tools/new_video.py` |
| `tools/new_video.py` cho video dọc | `tools/new_video.py --mode explainer_3d` hoặc `explainer_3d/tools/new_video.py` |
| `docs/kids-*.md`, `docs/director/`, mẫu MV | [kid_mv/docs](kid_mv/README.md), [kid_mv/examples](kid_mv/examples/safe-dialogue/README.md) |
| `PROMPT.md`, tài liệu model, ví dụ 3D | [explainer_3d/PROMPT.md](explainer_3d/PROMPT.md), [explainer_3d](explainer_3d/README.md) |
| `kit/` và `tools/` dùng chung | `<engine>/kit/`, `<engine>/tools/`. Cài thư viện trong từng engine theo README |
| Model, giọng, nhân vật | [kid_mv/assets](kid_mv/assets/README.md), [explainer_3d/assets](explainer_3d/assets/README.md) |
| Tạo dự án Lemo-Opuscar | [lemo-opuscar/adapter.py](lemo-opuscar/README.md) chạy độc lập |

## Dự án cũ

- Các lệnh chuyển tiếp như `node ../../kit/render.mjs` và `sh ../../kit/build.sh` chạy từ thư mục dự án. Bộ chọn đọc `creorkit.json`, `song.json`, `script.json` và chế độ trong `timeline.json`. Khi các tệp mâu thuẫn, kiểm tra lại dự án gốc. Tên cũ `kids_mv` và `explainer` vẫn được nhận. Lệnh tạo có slug nhưng thiếu chế độ vẫn mặc định 3D.
- Cập nhật các tệp tự viết có đường dẫn tới mã nội bộ hoặc `createRequire` để trỏ thẳng tới engine tương ứng, chẳng hạn `../../kid_mv/kit/package.json`. Các lệnh chuyển tiếp chỉ duy trì điểm vào dòng lệnh. Dùng lệnh cài trong README của từng engine khi chuyển máy.
- Git bỏ qua `videos/<slug>/`, `references/` và `<engine>/assets/local/`. Sao lưu riêng bản thu, lời, cảnh, thiết kế, phiên bản đã dùng và `cast.lock.json`. Giữ bản cũ của `models/` cho tới khi đã kiểm lại đường dẫn của từng dự án. Không tự ghi đè tài sản đã duyệt.

## Nâng cấp khẩu hình, an toàn và tạo hình

1. Chạy từ gốc repo với tên thư mục thật. Công cụ sau chỉ in báo cáo ra màn hình.

   ```sh
   python kid_mv/tools/review_voice.py videos/ten-bai/timeline.json
   ```

2. Trong bản sao, đặt `music.lipSync` thành `{"enabled":true,"policy":"sources"}`. Bản cũ có `lipSync:true` cũng sẽ đổi cách xử lý khi biên dịch lại. Đọc [nguồn âm](kid_mv/docs/kids-lyrics.md) và đánh dấu những lần phát âm thực sự. Nghe lại để xác nhận, rà cả `mouthCues` và hoạt ảnh tự viết trong `scene.js`. Đừng chuyển mọi hiệu ứng thành tiếng kêu.
3. Với dự án dùng Director, đặt `safetyReview:true` ở cấp ngoài của `song.json`, biên tập ba ý tưởng, vai và các đoạn cần giám sát theo [hướng dẫn an toàn](kid_mv/docs/safety.md). Nếu chuyển từ dàn cảnh thủ công, làm theo [Director](kid_mv/docs/director/README.md) để chuyển dữ liệu trước.
4. Tìm và ghim phiên bản theo [thư viện nhân vật](kid_mv/docs/characters/README.md). Cảnh tự viết cần chuyển tiếp `assets` vào `Kids.stage` và cung cấp đủ dữ liệu để QA kiểm tra. Thử trước với [mẫu bốn giây](kid_mv/examples/safe-dialogue/README.md).
5. Sau khi sửa, chạy lại `music_timeline.py`, cập nhật khóa khi đã chủ động đổi phiên bản, chạy `kids_qa.mjs --strict`, xem báo cáo, kiểm tra ba ảnh rồi chờ duyệt. Với luồng mới, sửa `song.json` hoặc `direction.json` sau khi biên dịch sẽ chặn xuất video cho đến khi tạo lại timeline. Khi thay bản thu hay tệp lời cũng cần biên dịch lại.

## Kiểm thử riêng

Từ gốc repo, dùng Python có phụ thuộc của từng engine. Các lệnh sau dùng PowerShell. Đặt `FFMPEG` nếu FFmpeg chưa có trong PATH.

```powershell
python -B -m unittest discover -s tools
python -B -m unittest discover -s lemo-opuscar/test
Push-Location kid_mv
& .\kit\.venv-music\Scripts\python.exe -B -m unittest discover -s kit/test
node --test "kit/test/*.test.mjs"
Pop-Location
Push-Location explainer_3d
python -B -m unittest discover -s tools
node --test "kit/test/*.test.mjs"
Pop-Location
```
