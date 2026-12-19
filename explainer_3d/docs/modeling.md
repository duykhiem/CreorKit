# Dựng model theo vật thật

## Chọn cách dựng trước khi viết scene.js

Luôn [tìm model miễn phí có sẵn](free3d.md) trước khi tự dựng. Không mua tài sản hoặc dùng dịch vụ thu phí. Chọn bản gần vật thật nhất sau khi xem nhiều góc và kiểm tra nguồn.

1. Chọn ảnh chính diện, góc nghiêng và một ảnh cấu tạo đúng loại đang kể. Với sinh vật, dùng thêm ảnh tư thế và cách phần mềm uốn theo khớp. Với hiện tượng, chọn ảnh thể hiện ranh giới, hướng chuyển động và tỉ lệ. Ghi nguồn, phần nhìn thấy và phần suy đoán vào FACTS.md. Không trộn hai biến thể có cơ chế khác nhau.
2. Đo tỉ lệ rộng, cao, sâu cùng vị trí các mốc nhận dạng. Trước khi lên màu, nhìn đường bao ở kích thước điện thoại. Nếu che nhãn mà vẫn khó nhận ra, sửa hình khối trước. Chi tiết nhỏ không cứu được sai tỉ lệ.
3. Với vật phức tạp, chọn GLB có quyền sử dụng, giữ các bộ phận cần chuyển động thành node riêng. Khi tự dựng, chọn theo hình học dưới đây. Dùng hình hộp hay hình cầu đơn lẻ cho chi tiết thật sự có dạng đó hoặc để thử bố cục.
4. Tạo nhóm theo chuyển động. Đặt trục quay tại bản lề, trục động cơ hoặc khớp. Cho hai đầu dây, ống, gân bám đúng điểm nối cả trước và sau chuyển động. Giữ lớp còn lại làm mốc khi tách lớp. Vỏ tạm mờ trong chuyển cảnh phải biến mất hẳn khi nhìn vào trong, trừ khi vật thật trong suốt.
5. Duyệt toàn cảnh, mặt cắt và góc cận, thêm góc sau nếu có đường nối bị khuất. Xem cả thời điểm giữa chuyển động và lúc chạm nhau. Sửa khi có chi tiết treo, xuyên vật, hở mép, đảo pháp tuyến, đường nối UV, viền lấp lỗ hoặc nhãn che thao tác. Nếu thiếu dữ liệu, đánh dấu minh họa trong tài liệu giao kèm.

## Công cụ dùng chung

| Hình cần dựng | API trong `build({THREE,K,M,TL,model})` |
|---|---|
| Thân hữu cơ, chuôi, quả, bình bất đối xứng | `M.loft([[y,rx,rz,x,z,góc],...],màu,opts)`. Tọa độ y tăng dần, hai bán kính dương, ba số cuối có thể bỏ. Thêm nhiều tiết diện ở vùng đổi độ cong. |
| Lá, vải, cánh, mặt nước | `M.surface((u,v)=>[x,y,z],màu,{cols:48,rows:28,finish:'fabric'})`. Hai tham số từ 0 đến 1. Dùng `mesh.userData.reshape(fn)` theo thời gian tuyệt đối. Tạo gấu, sống hoặc mép dày bằng đường cong cùng hàm. Tấm đơn không mô phỏng va chạm. |
| Ống, vỏ cong, vòng có mặt cắt | `M.shellArc(R,r,d,màu,{start:0,sweep:Math.PI*1.4})` theo trục +Z, góc tính bằng radian từ +X. Dùng `layeredWall` cho vách phẳng nhiều lớp. |
| Trục, gân, ống nối | `M.span(a,b,r,màu,{endRadius:r})` giữa hai điểm [x,y,z]. Với đầu cong dùng `M.pipe`. |
| Tách cụm | `const open=M.explode([[cửa,[0,0,.2]],[nắp,[0,.1,0]]])` sau khi lắp. Gọi `open(k)` trong update, k từ 0 đến 1, dịch theo hệ tọa độ cha. |
| Lưới đục lỗ | `K.part(new THREE.CylinderGeometry(.2,.2,.36,128,1,true),màu,{holes:[92,.015,.19],finish:'metal'})`. Số lỗ mỗi vòng, bước hàng (m), bán kính theo ô. Đây là lỗ cắt bằng shader, không có thành lỗ khi phóng đại. |

Đặt `finish` trên từng bộ phận. Chọn `satin` cho nhựa mịn, `enamel` cho men, `metal` cho kim loại, `rubber` cho cao su, `fabric` cho vải, `glass` kèm alpha cho kính và `matte` cho bề mặt nhám. Ánh phản chiếu là mô phỏng bằng shader. Bóng tiếp xúc màn hình bổ sung cho `M.contactShadow`. Với tấm hở, lưới dày hoặc chi tiết li ti, thử `outline:0` và bo cạnh thật.

## Nhập tài sản 3D của chủ đề

Đặt tệp dưới `videos/<slug>/assets/`. Ghi tác giả, giấy phép và nguồn của từng model. Tên tệp dùng chữ Latin không dấu, số, gạch nối hoặc gạch dưới. Ví dụ bên trong scene.js

```js
export async function build({THREE, model}) {
  const root = await model('assets/object.glb', {
    height: 0.6, // chiều cao đích tính bằng mét, giữ nguyên pivot trong tệp
    style: (node, material) => material === 'Steel' ? {finish:'metal'} : {}
  });
  const pivot = root.getObjectByName('Wheel');
  return {
    root,
    camera: () => ({eye:[.6,.6,2], target:[0,.3,0], fov:40}),
    update(t) { if (pivot) pivot.rotation.z = t; }
  };
}
```

Dùng GLB 2.0 không nén, nhúng toàn bộ dữ liệu, ảnh PNG/JPEG. Chế độ `toon` mặc định tương thích cảnh cũ, dùng lưới tĩnh, màu nền, UV0 và vật liệu cách điệu. Với mẫu chi tiết đã chọn qua thư viện, dùng `mode:'pbr'` để giữ vật liệu gốc, normal map, độ nhám, màu đỉnh, xương và morph theo GLB. Chế độ này không dùng các tùy chọn tô lại `style`, `finish`, `outline`. Xem [ví dụ và giới hạn](free3d.md).

## Kiểm thử

Từ gốc dự án đã cài phụ thuộc trong kit, chạy `node --test explainer_3d/kit/test/forms.test.mjs`. Hai ví dụ sau dùng kịch bản trống lời để kiểm tra hình.

```sh
python explainer_3d/tools/new_video.py thu-le --from examples/qua-le/script.json --channel "Tên kênh"
cd videos/thu-le
node ../../explainer_3d/kit/fixtures/pear.mjs
python ../../explainer_3d/kit/timeline.py
node ../../explainer_3d/kit/render.mjs still 0 le.png
cd ../..
python explainer_3d/tools/new_video.py thu-may --from examples/may-giat/script.json --channel "Tên kênh"
cd videos/thu-may
python ../../explainer_3d/kit/timeline.py
node ../../explainer_3d/kit/render.mjs check
node ../../explainer_3d/kit/render.mjs still 0 toan.png 5 cat.png 10 can.png
node ../../explainer_3d/kit/sheet.mjs duyet.png "Toàn cảnh" toan.png "Mặt cắt" cat.png "Cận cảnh" can.png
```

Trình tạo quả lê chỉ chạy một lần trong thư mục mới. Nó ghi `assets/pear.glb` từ hình học và họa tiết tự tạo. Lệnh `check` của Node kiểm tra tọa độ hữu hạn, báo cảnh mẫu, thống kê hình học và vật liệu. Vẫn cần xem trực tiếp ảnh render. Chọn `"look":"classic"` trong script.json rồi chạy lại timeline để đối chiếu cách tô màu cũ. Biến môi trường `CREOR_LOOK` ghi đè trường này. `CREOR_AO=0` tắt riêng bóng tiếp xúc màn hình.
