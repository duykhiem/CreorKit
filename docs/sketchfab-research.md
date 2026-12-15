# Có thể tải model Sketchfab miễn phí mà không đăng nhập không?

Kiểm tra ngày 16/12/2026 cho CreorKit.

**Có thể lấy một số model qua bản sao công khai trong Objaverse 1.0.** Đã đọc thành công hai tệp GLB của Digital Atlas of Ancient Life từ Hugging Face, không dùng tài khoản, cookie, token hay dịch vụ trả phí. Với một URL Sketchfab bất kỳ, không có bảo đảm UID sẽ nằm trong bộ dữ liệu này.

**Nếu bắt buộc lấy tệp trực tiếp từ Sketchfab**, [Download API](https://sketchfab.com/developers/download-api) yêu cầu xác thực để xin liên kết tải. Sketchfab mời nhà phát triển liên hệ riêng nếu cần cho người dùng cuối tải mà không đăng nhập. Chưa xác minh được họ có cấp ngoại lệ miễn phí cho CreorKit hay không. Theo [quy trình chính thức](https://sketchfab.com/developers/download-api/downloading-models), bước lấy tệp từ liên kết tạm không đòi hỏi đăng nhập lần nữa vì liên kết đã chứa quyền tải có thời hạn. Việc tìm thấy thông tin và nút tải của mẫu CC0 chưa cấp quyền tải ẩn danh bằng API.

## Hai GLB đã kiểm tra qua kho công khai

Các liên kết GLB bên dưới trỏ đến kho dữ liệu của Allen Institute for AI. Hai trang Sketchfab ghi CC0 và metadata của Objaverse đều có `license = cc0`. Tác giả dựng mẫu là Emily Hauf, đăng bởi Digital Atlas of Ancient Life.

| Mẫu | Tải công khai | Kết quả kiểm tra |
|---|---|---|
| [Coelophysis](https://sketchfab.com/3d-models/vertebrate-coelophysis-dinosaur-model-e20f6c50d8e34b14bcfdfcd43be7cfdc) | [GLB, 6.724.800 byte](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-045/e20f6c50d8e34b14bcfdfcd43be7cfdc.glb) | 203.758 mặt theo metadata, 2 mesh, 1 JPEG, 0 clip. Bản quét tượng kim loại trưng bày, chỉ phù hợp khi cần minh họa hiện vật. |
| [Hộp sọ Tyrannosaurus rex](https://sketchfab.com/3d-models/vertebrate-tyrannosaurus-rex-skull-mote-cf48487de55d454b8adc92dce2840a0d) | [GLB, 21.949.684 byte](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-092/cf48487de55d454b8adc92dce2840a0d.glb) | 618.101 mặt theo metadata, 7 mesh, 1 JPEG, 0 clip. Đây là bản quét khuôn đúc hộp sọ, không phải T-Rex toàn thân. |

Cả hai lượt tải nhận HTTP 200. Đã đọc hết tệp trong bộ nhớ, đối chiếu chiều dài thực với tiêu đề GLB 2.0 và đọc khối JSON. Không thấy phần mở rộng bắt buộc. Chưa render hoặc kiểm hình hai mẫu. Mã SHA-256 để đối chiếu với bản đã thử, theo thứ tự trên

```text
b24ae825f11388b2b6ebb1f35053e610f41472dd568b0839a294ff88b0c359f6
98ef3adf84d1252fcaefe100e2a8860bf88d8746801d588c4fc0008334b94d5d
```

## GitHub và phản hồi của cộng đồng

| Dự án | Điều đã kiểm tra | Ý nghĩa với CreorKit |
|---|---|---|
| [allenai/objaverse-xl](https://github.com/allenai/objaverse-xl/blob/main/objaverse/__init__.py#L64-L132) | Mã Python tra UID trong chỉ mục và đọc tệp GLB công khai trên Hugging Face. [Mô-đun Sketchfab](https://github.com/allenai/objaverse-xl/blob/main/objaverse/xl/sketchfab.py#L155-L222) cũng tham chiếu kho này. | Lựa chọn đã xác minh thực tế. Có thể tra UID riêng lẻ, giữ nguồn và kiểm tra từng giấy phép. Dữ liệu lưu trữ có thể khác bản mới nhất. |
| [sketchfab/blender-plugin](https://github.com/sketchfab/blender-plugin#login) và [sketchfab/godot-plugin](https://github.com/sketchfab/godot-plugin) | Đều yêu cầu tài khoản. [Issue #211 của plugin Blender](https://github.com/sketchfab/blender-plugin/issues/211) mô tả phiên dùng lại token. | Đăng nhập một lần rồi lưu phiên vẫn là xác thực. Không phù hợp yêu cầu ẩn danh. |
| seryi882/sketchfab-cli | Dự án tự giới thiệu khả năng xuất dữ liệu xem trước không cần tài khoản. Người dùng báo trường hợp [mất biến đổi và vật liệu](https://github.com/seryi882/sketchfab-cli/issues/3) hoặc [chỉ có ảnh thu nhỏ](https://github.com/seryi882/sketchfab-cli/issues/5). | Không có cơ sở bảo đảm chất lượng ngang bản phát hành, đặc biệt với cảnh cận và khớp cơ khí. Không dùng cho quy trình sản xuất. |
| seryi882/sketchfab-downloader-extension | [Issue #1](https://github.com/seryi882/sketchfab-downloader-extension/issues/1) phản ánh lỗi texture. [Issue #10](https://github.com/seryi882/sketchfab-downloader-extension/issues/10) hỏi về hỗ trợ bộ xương và hoạt ảnh. | Đây là phản hồi cộng đồng, chưa phải kiểm thử độc lập về độ tin cậy hoặc quyền sử dụng. Không cài tiện ích. |
| [mintdotgg/free-3d-models](https://github.com/mintdotgg/free-3d-models) | Kho CC0 độc lập có danh mục, ảnh mẫu và đường dẫn GLB. | Dùng để tìm một vật cùng loại khi không cần đúng UID. Kiểm tra lại chi tiết và tỷ lệ theo ảnh thật. |

Không cài hay chạy các công cụ trích dữ liệu trình xem. Cần tách quyền sử dụng tác phẩm khỏi cách lấy tệp và tuân thủ [điều khoản Sketchfab](https://sketchfab.com/terms). Giấy phép mã nguồn của một công cụ không thay cho giấy phép riêng của từng model.

## Tích hợp tìm kiếm theo UID

Đã có [hai lệnh tra cứu và tải GLB](objaverse.md) trong CreorKit. Tại thời điểm kiểm tra, bản Coelophysis qua lệnh mới trùng SHA-256 với lần tải độc lập.

1. Tìm bằng tiếng Anh và tên đồng nghĩa. Nhận UID 32 ký tự từ kết quả công khai. Với quy trình CC0 của CreorKit, chỉ xét mẫu cho tải có giấy phép CC0 đã kiểm tra.
2. Đọc [chỉ mục công khai](https://huggingface.co/datasets/allenai/objaverse/resolve/main/object-paths.json.gz) một lần và lưu cục bộ nếu cần. Bản thử dài 19.803.736 byte nén, có 798.759 khóa. Trong 7 UID mẫu đã có từ đợt tìm trước, 6 UID cổ sinh vật xuất hiện và một UID liên quan tới tìm kiếm máy giặt vắng mặt. Đây là kiểm tra điểm, không dùng tỷ lệ 6/7 để dự đoán độ phủ chung.
3. Với đường dẫn dạng `glbs/000-045/<uid>.glb`, đọc metadata ở [metadata/000-045.json.gz](https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/000-045.json.gz) rồi tra đúng khóa. Loại khi thiếu nguồn, giấy phép không khớp hoặc trạng thái cho tải không rõ. Nếu UID không tồn tại, chọn nguồn mở khác hay đề nghị xác thực chính thức.
4. [Giấy phép Objaverse](https://huggingface.co/datasets/allenai/objaverse/blob/main/README.md#license) áp dụng ODC-By 1.0 cho toàn bộ cơ sở dữ liệu. Từng model có giấy phép riêng. Chỉ một phần kho là CC0. Ghi nguồn Objaverse, URL trang model, UID, tác giả, giấy phép và hash vào hồ sơ tài sản. Không gắn nhãn CC0 cho toàn bộ kho.
5. Lấy riêng GLB cần dùng. Kiểm tra kích thước, hash và độ tương thích với Three.js. Render các góc chuẩn trước khi chọn. Với model sinh vật, cần kiểm tra cấu trúc thật, tư thế và chuyển động. Số mặt lớn không bảo đảm đúng giải phẫu.

## Thử độ phủ với ô tô và tàu

Qua tìm kiếm Sketchfab CC0, `passenger train` và `railway train` chỉ trả về đèn đầu máy trong lượt thử. `coupe` và `sports car` không trả về ứng viên CC0, còn `sedan` có hai mẫu xe tỉ lệ 1:24. Đây là lý do nên có thêm nguồn dự phòng.

Các trang độc lập công bố mẫu CC0 sau đây. Trong ba bài thử, đã tải và dựng thử Innerscene và Spectral GT RS. Mẫu Mint chỉ được xem mô tả.

- [Innerscene, đoàn tàu khách không thương hiệu](https://www.innerscene.com/tools/library/3d-parts/streamlined-passenger-train-on-track-a-b-units-and-five-cars-413c5331). Có đầu máy, toa và đường ray, thích hợp kiểm tra ngoại cảnh.
- [Mint, đầu máy khách chạy điện](https://mint.gg/free-3d-models/passenger-train). Mẫu GLB tĩnh có texture nhúng, 19.684 tam giác theo trang giới thiệu.
- [Spectral GT RS trên GitHub](https://github.com/JaronKBragg7337/spectral-gt-rs). Bản thử lộ tựa đầu trên nóc và một số chi tiết xuyên nắp. Giữ cụm bánh và các bộ phận phù hợp. Dựng lại thân theo vị trí trục bánh. Đây là ví dụ cần duyệt bằng hình dù file có rất nhiều bộ phận tách riêng.
