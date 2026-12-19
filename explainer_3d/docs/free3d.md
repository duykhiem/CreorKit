# Chọn model miễn phí theo vật thật

Trước khi chọn, ghi **cảnh cận khó nhất** và dấu hiệu bắt buộc để nhận ra đối tượng. Ví dụ, một con vật sống phải có đúng cấu trúc cơ thể và tư thế. Tượng kim loại, bộ xương hoặc khuôn đúc có thể được gắn đúng tên loài và có hàng trăm nghìn mặt nhưng không đạt yêu cầu này. Với thiết bị, thử mở lớp vỏ và kiểm tra điểm nối khi khớp đang chuyển động. Nếu phải dùng hai model khác nhau, ghi rõ phần nào làm cảnh toàn, phần nào minh họa cơ chế và giữ một mốc chung khi chuyển cảnh.

Xem [đối chiếu nguồn Sketchfab và Objaverse](sketchfab-research.md), [lệnh lấy bản CC0 công khai theo UID](objaverse.md) và [cách chọn kỹ thuật cắt lớp theo dữ liệu trong model](3d-explainer-research.md).

Dùng từ gốc repo. Không mua model, dùng API tính phí, nhập khóa dịch vụ hoặc gửi kịch bản, ảnh riêng tư lên dịch vụ tạo 3D. Công cụ tìm kiếm trực tuyến chỉ cần từ khóa chung. Model nằm ở `assets/local/free3d/`, bản dùng trong từng video nằm ở `videos/<slug>/assets/`. Cả hai thư mục đều không đưa lên Git.

## Chọn theo hình, cơ chế và góc máy

1. Xác định đúng loại vật hoặc loài từ ảnh tham chiếu. Dịch sang tiếng Anh rồi tìm bằng tên phổ thông, tên kỹ thuật hoặc khoa học và các cách viết khác. Dùng `--alias` cho từ đồng nghĩa còn thiếu, kể cả khi chủ đề hiếm. Giữ đặc điểm phân biệt của chủ đề. Ví dụ, một máy cửa trên không thay được máy cửa trước.
2. Tra thư viện cục bộ, [Poly Haven](https://polyhaven.com/models), rồi mở rộng sang nguồn phù hợp. Tìm riêng model toàn vật và phần bên trong. Không dùng hộp sọ làm đại diện cho cả con vật. Mục “Tag matches only” có thể chỉ chứa vật cần tìm ở hậu cảnh. Dòng “English search” in các cụm thực tế, kể cả khi nhận một trong số ít tên tiếng Việt đã có ánh xạ cục bộ.
3. Kiểm tra nguồn và quyền sử dụng từng tài sản. Các nguồn tích hợp tự động giới hạn ở CC0. Xem ảnh mẫu của nhiều ứng viên, lọc mẫu thiếu chi tiết, sai hình, nhãn hiệu hoặc khác biến thể trước khi tải. Chỉ tải từng ứng viên cần xem. Tuân thủ quy tắc chặn tải trong AGENTS.md.
4. So sánh bốn góc render của ít nhất hai mẫu khi có lựa chọn. Ưu tiên đúng đường bao, tỉ lệ, kết cấu chỗ tiếp giáp, vật liệu và chi tiết nhìn thấy ở cỡ khung thật. Xem riêng ảnh cận để phát hiện kính đen, mặt lộn, bóng giả, UV vỡ, vật liệu sai. Mật độ tam giác và kích thước ảnh chỉ giúp sàng lọc. Mẫu nhiều tam giác vẫn có thể thiếu mặt sau hoặc chi tiết bên trong.
5. Kiểm tra khả năng chuyển động và mặt cắt. Với động vật, đối chiếu tư thế, trục khớp, điểm chạm đất. Với thiết bị, kiểm tra có node tách rời và đúng cấu tạo bên trong. Không khẳng định có chi tiết bị che chỉ dựa vào vỏ ngoài. Nếu mẫu tổng thể đủ tốt nhưng thiếu nội thất, dựng bổ sung theo nguồn bằng Three.js. Khi không có mẫu đủ tốt, ghi rõ giới hạn trước khi dùng hình minh họa.
6. Dùng `select` sau khi xem ảnh, ghi lý do cụ thể. Đưa nguồn, tác giả, giấy phép, điểm chưa kiểm chứng và phần tự dựng vào FACTS.md. Giữ quy trình duyệt ba ảnh của video chính.

## Tìm và xem

```sh
python explainer_3d/tools/free3d.py search "alarm clock"
python explainer_3d/tools/free3d.py search "front load washing machine" --alias "front loading washing machine" --sketchfab
python explainer_3d/tools/free3d.py search "Tyrannosaurus rex" --sketchfab
python explainer_3d/tools/free3d.py search "Tyrannosaurus rex skull" --alias "T. rex cranium" --sketchfab
python explainer_3d/tools/free3d.py search "desk lamp" --offline
python explainer_3d/tools/free3d.py get ph-alarm_clock_01 --res 2k
python explainer_3d/tools/free3d.py preview ph-alarm_clock_01-2k
```

`search` tìm trong cache và chỉ mục [Poly Haven](https://polyhaven.com/our-api). Dùng `--refresh` để cập nhật chỉ mục và `--offline` để không gọi mạng. Dùng [model_terms.json](../tools/model_terms.json) để bổ sung nhóm tên thường dùng. Tên liên quan có thể chỉ gần nghĩa, vì vậy luôn đọc mô tả và kiểm tra đúng loại. Mỗi từ khóa gửi vào Sketchfab tạo một truy vấn riêng khi có `--sketchfab`. Kết quả được gộp theo ID. Nếu một tên thuộc nhiều chủ đề, thêm từ mô tả loại vật.

`get ph-…` sử dụng [tài sản CC0 của Poly Haven](https://polyhaven.com/license), kiểm tra kích thước và mã kiểm tra của từng thành phần, đóng gói GLB cục bộ. Thử 2K trước, chọn 4K khi góc cận cần thêm chi tiết và bộ nhớ cho phép. Giới hạn 256 MiB cho mỗi model. Không tự giảm chất lượng khi gặp lỗi. `preview` dùng chính bộ dựng CreorKit và sinh `preview.png` cùng bốn ảnh riêng trong thư mục ID. Đây là ảnh đánh giá tài sản, chưa phải khung hình xuất bản.

[Sketchfab](https://sketchfab.com/developers/download-api) yêu cầu đăng nhập để tải. Công cụ chỉ tìm công khai các mẫu cho tải và có giấy phép CC0, không dùng cookie hoặc tự đăng nhập. Sau khi xác nhận đúng trang, đúng quyền và có bản GLB hợp lệ, nhập bằng `python explainer_3d/tools/free3d.py import-sf sf-<uid> path/to/model.glb`. Mã nguồn được đối chiếu thủ công với trang tác giả. Tệp nhập tay không được nhà cung cấp xác thực qua hash.

## Nguồn của Lemo-Opuscar và OpenMontage

- [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar/tree/main/core/assets/polyhaven) dùng Poly Haven. Nếu có bản clone chứa các asset ở `videos/lemo`, chạy `python explainer_3d/tools/free3d.py get lemo-desk_lamp_arm_01` hoặc `python explainer_3d/tools/free3d.py get lemo-tea_set_01` để đóng gói trực tiếp bản 1K. Để chọn độ phân giải khác, tra Poly Haven theo tên.
- [Danh mục Kenney của OpenMontage](https://github.com/duykhiem/OpenMontage/blob/main/tools/graphics/threejs_asset_catalog.py) gồm [Nature Kit](https://kenney.nl/assets/nature-kit), [Fantasy Town Kit](https://kenney.nl/assets/fantasy-town-kit) và [Survival Kit](https://kenney.nl/assets/survival-kit). Các mẫu cách điệu thích hợp làm nền hơn cảnh cận tả thực. Khi có ZIP chính thức đã kiểm tra giấy phép, dùng `python explainer_3d/tools/free3d.py kenney kenney-nature-kit path/to/pack.zip`. Hai ID khác là `kenney-fantasy-town-kit` và `kenney-survival-kit`. Chỉ chọn đúng ZIP tương ứng. Công cụ lập chỉ mục GLB/glTF, lưu hash ZIP và đọc thành phần cần thiết trong gói. Không tự tải toàn bộ kho.

## Đưa vào cảnh

Ví dụ với thư mục video đã có `script.json`. Chỉ dùng lý do phù hợp với cảnh đã kiểm tra.

```sh
python explainer_3d/tools/free3d.py select ph-alarm_clock_01-2k ten-video --reason "Mặt số đọc rõ, hai chuông và búa gõ đúng mẫu tham chiếu"
```

Lệnh chép một GLB và một tệp `.source.json` lưu xuất xứ, SHA-256 và lý do. Trong hàm `async build({model, THREE, K, M, TL})` của scene.js

```js
const clock = await model('assets/ph-alarm_clock_01-2k.glb', {mode:'pbr',height:0.18});
root.add(clock);
```

Chiều cao trên là ví dụ. Sử dụng số đo thực tế khi có nguồn. Chế độ PBR giữ vật liệu gốc, thêm ánh sáng môi trường và đèn studio. Bộ dựng sẽ báo khi phải suy ra độ trong của kính BLEND có ảnh RGB thiếu alpha. Dùng `repairGlass:false` nếu cần giữ nguyên vật liệu đó. File GLB phải nhúng ảnh PNG/JPEG và buffer, không dùng Draco, Meshopt hoặc KTX2. Không tự chuyển FBX, OBJ hoặc tạo xương.

Nếu GLB đã có chuyển động, truyền `{mode:'pbr',clip:0}` hoặc tên clip. Gọi `obj.userData.seek(t)` trong `update(t)`. Xem các mốc giữa chu kỳ để kiểm tra trượt chân, va chạm và khớp. Chế độ mặc định `toon` tiếp tục dùng cho vật tĩnh và cảnh cũ.

Chạy `python explainer_3d/tools/test_free3d.py` và `node --test explainer_3d/kit/test/forms.test.mjs` để kiểm thử ngoại tuyến.
