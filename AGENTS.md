# CreorKit · Chọn quy trình

Xác định một engine trước khi tạo tệp. Chỉ đọc tiếp hướng dẫn của engine đó.

| Yêu cầu | Thư mục và hướng dẫn |
|---|---|
| Hoạt hình thiếu nhi, nhạc Suno, MV 2D | [kid_mv](kid_mv/AGENTS.md) |
| Giải thích 3D, cắt lớp, thuyết minh | [explainer_3d](explainer_3d/AGENTS.md) |
| Yêu cầu đích danh Lemo-Opuscar | [lemo-opuscar](lemo-opuscar/AGENTS.md) |

- Ưu tiên engine người dùng chỉ định. Với dự án cũ, đọc `videos/<slug>/creorkit.json`, hoặc nhận diện `song.json` cho MV và `script.json` cho 3D. `kids_mv` và `explainer` là bí danh cũ. Nếu tệp nhận diện mâu thuẫn, xác minh trước khi sửa. Không chuyển sang engine khác khi thiếu phụ thuộc.
- Từng engine quản lý mã, tài sản, cài đặt, tài liệu, ví dụ và kiểm thử riêng. Mã ở gốc chỉ chọn lệnh và giữ tương thích. Không nhập mã của engine khác. Tài sản đã duyệt theo kênh nằm trong `<engine>/assets/local/`. Không tự ghi đè phiên bản đã duyệt.
- Khi làm video thật, xác nhận tên kênh nếu chưa biết và tuân thủ bước duyệt của engine. Nghiên cứu và bảo trì dùng dữ liệu thử riêng. Chỉ ghép nhạc, gửi tệp, đăng bài hoặc commit khi được yêu cầu. Không đưa video, giọng, tệp nhạc, kịch bản riêng, tài sản riêng hoặc references lên GitHub.
- Chỉ dùng tài nguyên miễn phí có quyền sử dụng. Không chép nhãn hiệu, nhân vật hay cảnh phim của người khác. Nếu trình cài hoặc tải bị chặn, dừng và báo lệnh cùng lỗi, không né giới hạn. Nói rõ những gì đã kiểm tra và những gì chưa kiểm được.
- Các lệnh trong README gốc tính từ gốc CreorKit. Giữ nguyên các dự án trong `videos/` khi nâng cấp. Xem [hướng dẫn chuyển đổi](MIGRATION.md).
