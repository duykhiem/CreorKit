# CreorKit

Chọn một engine rồi mở tài liệu của engine đó. Mỗi engine có thể được cài và kiểm thử riêng. Claude Code đọc `CLAUDE.md` và Codex đọc [AGENTS.md](AGENTS.md) để đi đúng quy trình.

| Làm gì | Bắt đầu | Dữ liệu chính |
|---|---|---|
| Hoạt hình thiếu nhi từ bản thu và lời | [kid_mv](kid_mv/README.md) | song.json, direction.json, cast.lock.json |
| Video giải thích 3D cắt lớp | [explainer_3d](explainer_3d/README.md) | script.json, scene.js |
| Bàn giao trực tiếp cho Lemo-Opuscar | [lemo-opuscar](lemo-opuscar/README.md) | brief trong thư mục dự án |

## Lệnh từ gốc repo

```sh
python kid_mv/tools/new_video.py --help
python explainer_3d/tools/new_video.py --help
python lemo-opuscar/adapter.py --help
```

Gọi trực tiếp công cụ của engine đã chọn bằng môi trường Python tương ứng. Khi tạo dự án, công cụ tự tạo `videos/<slug>/` và ghi tên engine vào `creorkit.json`. Từ thư mục dự án, dùng đường dẫn tới đúng engine, ví dụ `node ../../kid_mv/kit/render.mjs check` cho MV.

## Dữ liệu trên máy

- Dự án riêng nằm ở `videos/<slug>/`. Tài sản dùng lại nằm trong `kid_mv/assets/`, `explainer_3d/assets/` hoặc `lemo-opuscar/assets/` tùy engine. Phần `local/` chứa nhân vật đã duyệt, mô hình và tệp cá nhân, được Git bỏ qua.
- Git bỏ qua `references/` và nội dung dự án. [Mèo Trăng 1.0.0](kid_mv/assets/README.md) là ngoại lệ được phép lưu trong repo. Hãy sao lưu độc lập các tài sản riêng, khóa phiên bản và tệp nguồn trước khi chuyển máy.

## Kiểm thử

Chạy từ gốc bằng PowerShell sau khi cài phụ thuộc của từng engine. Đặt biến `FFMPEG` nếu cần chỉ định đường dẫn FFmpeg.

```powershell
Push-Location kid_mv
& .\kit\.venv-music\Scripts\python.exe -B -m unittest discover -s kit/test
node --test "kit/test/*.test.mjs"
Pop-Location

Push-Location explainer_3d
python -B -m unittest discover -s tools
node --test "kit/test/*.test.mjs"
Pop-Location

python -B -m unittest discover -s lemo-opuscar/test
```
