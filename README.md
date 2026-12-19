# CreorKit

Chọn một engine rồi mở tài liệu của engine đó. Mỗi engine có thể được cài và kiểm thử riêng. Claude Code đọc `CLAUDE.md` và Codex đọc [AGENTS.md](AGENTS.md) để đi đúng quy trình.

| Làm gì | Bắt đầu | Dữ liệu chính |
|---|---|---|
| Hoạt hình thiếu nhi từ bản thu và lời | [kid_mv](kid_mv/README.md) | song.json, direction.json, cast.lock.json |
| Video giải thích 3D cắt lớp | [explainer_3d](explainer_3d/README.md) | script.json, scene.js |
| Bàn giao trực tiếp cho Lemo-Opuscar | [lemo-opuscar](lemo-opuscar/README.md) | brief trong thư mục dự án |

## Lệnh từ gốc repo

```sh
python tools/new_video.py --mode kid_mv --help
python tools/new_video.py --mode explainer_3d --help
python tools/new_video.py --mode lemo-opuscar --help
```

Có thể gọi thẳng công cụ của từng engine. Các lựa chọn tường minh tránh nhầm với mặc định 3D của lệnh cũ. Chạy bằng Python có các gói của engine đã chọn. Không cần cài cả ba.

## Dữ liệu trên máy

- Dự án riêng nằm ở `videos/<slug>/`. Tài sản dùng lại nằm trong `kid_mv/assets/`, `explainer_3d/assets/` hoặc `lemo-opuscar/assets/` tùy engine. Phần `local/` chứa nhân vật đã duyệt, mô hình và tệp cá nhân, được Git bỏ qua.
- Git bỏ qua `references/` và nội dung dự án. [Mèo Trăng 1.0.0](kid_mv/assets/README.md) là ngoại lệ được phép lưu trong repo. Hãy sao lưu độc lập các tài sản riêng, khóa phiên bản và tệp nguồn trước khi chuyển máy.
- [Chuyển đổi dự án cũ, đường dẫn và kiểm thử](MIGRATION.md). Lệnh trong `kit/` và `tools/` ở gốc chỉ chuyển tiếp. Mỗi engine tự có tệp khóa phụ thuộc và chương trình dựng, hoặc bộ kết nối riêng.
