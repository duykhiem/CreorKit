# Tài sản của kid_mv

Đặt bộ nhân vật đã duyệt trong `kid_mv/assets/local/<kênh>/<bộ>/<phiên-bản>/`. Ví dụ một phiên bản chứa `art.mjs`, `catalog.json`, thư mục `layers/` và ảnh PNG nền trong của các dáng kiểm tra. Git bỏ qua tài sản mới theo mặc định. Cần sao lưu riêng với khóa phiên bản `cast.lock.json` của từng dự án.

Bộ [Mèo Trăng 1.0.0](local/mam-thong-minh/meo-trang/1.0.0/catalog.json) đã được chủ kênh cho phép lưu trong Git. Khi clone, chạy `node kid_mv/tools/characters.mjs verify` để kiểm tra mèo con, mèo mẹ và chim bạn. Giữ nguyên từng byte của phiên bản này. Muốn đổi tạo hình, tạo phiên bản mới và xin phép trước khi đưa lên Git.

Từ gốc CreorKit, dùng `node kid_mv/tools/characters.mjs list` để tra cứu. Xem [cách lưu, ghim và kiểm tra nhân vật](../docs/characters/README.md) trước khi thêm bộ mới. Không đặt tài sản của engine khác tại đây.
