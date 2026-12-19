# Tra một UID Sketchfab trong Objaverse 1.0

Chạy từ gốc repo. Lệnh `search` không gọi Objaverse. Chỉ khi dùng `objaverse` hoặc `get ov-…`, công cụ mới đọc [chỉ mục chính thức](https://huggingface.co/datasets/allenai/objaverse/resolve/main/object-paths.json.gz) khoảng 20 MB nén và phần metadata liên quan. Hai tệp nén được giữ ở `assets/local/free3d/objaverse-1/`. Dữ liệu trên Sketchfab được kiểm tra lại trước mỗi lần tải GLB mới.

Ví dụ với [bản quét tượng Coelophysis](https://sketchfab.com/models/e20f6c50d8e34b14bcfdfcd43be7cfdc) do Digital Atlas of Ancient Life đăng. Đây là tượng trưng bày, chỉ dùng làm ví dụ kỹ thuật. Lệnh đầu tra thông tin, lệnh thứ hai mới tải GLB và lệnh cuối dựng bốn góc xem thử.

```sh
python explainer_3d/tools/free3d.py objaverse e20f6c50d8e34b14bcfdfcd43be7cfdc
python explainer_3d/tools/free3d.py get ov-e20f6c50d8e34b14bcfdfcd43be7cfdc
python explainer_3d/tools/free3d.py preview ov-e20f6c50d8e34b14bcfdfcd43be7cfdc
```

Nếu có ID dạng `sf-…` từ tìm kiếm, bỏ tiền tố để lấy UID. Công cụ chỉ tải bản công khai từ kho Allen Institute for AI khi cả hai hồ sơ cùng UID, cùng tài khoản đăng, cho phép tải, xác nhận CC0 và không giới hạn tuổi. Nếu UID vắng mặt hoặc không xác nhận được, chọn nguồn khác theo [quy trình model miễn phí](free3d.md). Không cần token hay bộ trích xuất từ trình xem.

GLB giới hạn 256 MiB và đi qua cùng bước kiểm tra cấu trúc, tệp ngoài và hình tam giác như các nguồn khác. `source.json` lưu nguồn, người đăng, mô tả gốc, giấy phép và SHA-256 tính từ bản tải về. Hash giúp phát hiện thay đổi sau khi lưu. Kiểm tra tác giả thực tế trong mô tả, ghi vào `FACTS.md` và xem ảnh trước khi chọn. Bản lưu có thể khác bản hiện tại. [Kho Objaverse](https://huggingface.co/datasets/allenai/objaverse/blob/main/README.md#license) dùng ODC-By 1.0 cho cơ sở dữ liệu, từng model có giấy phép riêng. Xem thêm [kết quả kiểm tra mẫu](sketchfab-research.md).
