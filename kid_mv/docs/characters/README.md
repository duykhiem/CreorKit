# Thư viện nhân vật 2D

Dùng cho động vật vẽ theo lớp trong `kid_mv`. Mỗi bộ có một phiên bản bất biến và ID riêng cho từng nhân vật. Tài sản của kênh ở `kid_mv/assets/local/`. Các ví dụ ID bên dưới chỉ hoạt động khi kho tương ứng đã được cài trên máy. Các lệnh chạy từ gốc CreorKit.

## Tìm trước khi vẽ

1. Nếu dự án đã có `cast.lock.json`, ưu tiên phiên bản trong khóa. Không thay bằng phiên bản mới chỉ vì thấy thiết kế cùng tên.
2. Nếu dự án mới, tìm theo kênh, tên, ID hoặc biệt danh. Lệnh chuẩn hóa Unicode NFC, giữ dấu, xếp tên khớp chính xác lên trước và trả mọi mẫu chứa chuỗi tìm. Đọc cả cụm “mèo mẹ” trước khi tìm “mèo”. Đối chiếu tên kênh ở đầu ID, tuổi, quan hệ gia đình và ảnh `preview`. Hỏi khi có nhiều khả năng và không đủ ngữ cảnh.
3. Chép đối tượng `actor` kết quả vào `cast` trong `song.json` hoặc `direction.json`. Giữ cả bốn trường. Nếu hai tệp cùng định nghĩa một vai, Director lấy bản trong `direction.json`. Mỗi MV có thể dùng tên vai riêng. Không suy nguồn âm từ loài hoặc biệt danh.

```sh
node kid_mv/tools/characters.mjs list "mèo mẹ"
node kid_mv/tools/characters.mjs verify
```

```json
{
  "cast": {
    "be": {
      "assetId": "mam-thong-minh/meo-trang/meo-trang-con",
      "assetVersion": "1.0.0",
      "kind": "cat",
      "ageBand": "preschool"
    },
    "me": {
      "assetId": "mam-thong-minh/meo-trang/meo-trang-me",
      "assetVersion": "1.0.0",
      "kind": "cat",
      "ageBand": "adult"
    }
  }
}
```

Khai báo các nét chung trong `families` phù hợp với bản khóa. Bảng màu riêng xung đột sẽ bị từ chối. Tuổi thuộc tài sản, còn việc ai đang chăm sóc trẻ phải kiểm tra theo từng cảnh. Khai báo mọi vai, cả khi chỉ lắng nghe, trong cast và đặt đường diễn cho họ.

## Ghim và kiểm tra

Biên dịch timeline như thường lệ, sau đó tạo khóa **trước** khi QA hoặc dựng hình.

```sh
node kid_mv/tools/characters.mjs lock videos/ten-bai
cd videos/ten-bai
node ../../kid_mv/kit/render.mjs faces mau
node ../../kid_mv/kit/kids_qa.mjs --strict
```

Giữ `scene.js` truyền nguyên context. Ví dụ tối thiểu là `export function build(ctx) { return ctx.Kids.stage(ctx) }`. Khi thêm bối cảnh, dùng `Kids.stage({...ctx, TL}, customize)`. Không xóa nhóm hình của vai hoặc tạo bản sao đứng ngoài danh sách. Lệnh xem mặt và bộ dựng dùng cùng nguồn vẽ. Với mẫu chỉ có chính diện, ba hàng của `faces` là ba hướng nhìn. Một gợi ý góc nghiêng do Director tạo được diễn bằng ánh mắt, không giả lập một góc vẽ mới. Yêu cầu góc chưa hỗ trợ ở cấp `cast` sẽ bị từ chối.

Khóa ghim danh tính, phiên bản, biến thể và SHA-256 của danh mục. Danh mục ghi dấu kiểm tra nguồn, bộ vẽ, PNG và RGBA của lớp. Giữ nguyên một khóa đã duyệt. Khi chủ động đổi phiên bản, lưu dự án cũ cùng khóa rồi lập bản dự án riêng, tạo khóa mới và duyệt lại ảnh. Nếu thiếu bản cũ, khôi phục từ sao lưu. Không có chế độ tự lùi về hình mặc định.

## Thêm bộ mới

Dùng mã do bạn kiểm soát. `art.mjs` là JavaScript thực thi được. Kiểm tra mã trước khi chạy `save`, `verify` hoặc mở kho từ máy khác. Mã kiểm tra giúp phát hiện thay đổi, không chứng minh tác giả hay quyền sử dụng.

Chuẩn bị hai tệp trong một thư mục nguồn riêng. Tách đường vẽ khỏi khung cảnh, lời và đồng hồ bài hát. Tên dưới đây là ví dụ kỹ thuật, chỉ ghi `approved` sau khi tạo hình được duyệt.

**character-pack.json**

```json
{
  "channel": "ten-kenh",
  "pack": "khu-vuon",
  "version": "1.0.0",
  "status": "approved",
  "rights": "Ghi tác giả, nguồn, giấy phép và phạm vi sử dụng",
  "approval": "Ghi dự án, ngày và ảnh đã duyệt",
  "characters": {
    "meo-nho": {
      "tag": "baby",
      "name": "Mèo nhỏ",
      "aliases": ["Mèo con"],
      "ageBand": "preschool",
      "scale": 0.9,
      "cast": {"kind": "cat", "fur": "#fffdf5"},
      "anchors": {
        "head": [0,0,-210], "mouth": [0,0,-155],
        "crown": [0,0,-340], "paw": [0,65,-65],
        "leftFoot": [0,-59,0], "rightFoot": [0,59,0]
      },
      "poses": {
        "idle": [1.2,0,0,0.9,0,0,0,"ok","rest",[0,0]],
        "call": [1.2,0,0,0.9,0,0,0,"ok","o",[0,0]]
      }
    }
  }
}
```

**art.mjs**

- Xuất `make({art, brushes, group, cast})` trả về hàm `(parent, order, tag) => pose`. Truy cập mẫu bằng `cast[tag]`. Bộ nạp truyền trực tiếp nguồn đã khóa vào Node và trình duyệt. Không dùng import tương đối hoặc tải mã từ xa.
- Khởi tạo lớp bằng `art` và `group` một lần. Giữ thứ tự vẽ tương đối trong khoảng từ `order` đến dưới `order+29`. Không thêm bớt lớp theo khung hình. Gốc nhân vật ở chân, trục Y hướng xuống. Dùng dáng chuẩn khoảng 360 đơn vị chiều cao trước hệ số riêng của vai. Mỗi điểm neo là `[chỉ số lớp, x, y]` theo hệ tọa độ nhóm cha của lớp. Đếm từ 0 theo thứ tự duyệt cây mesh, gồm cả lớp ẩn.
- Hàm `pose(t,x,y,k,lean,aim,up,mood,lip,arms,phase=0)` nhận giây tuyệt đối, vị trí và tỉ lệ cục bộ, góc nghiêng radian, hai hướng nhìn trong [-1,1], nét mặt `ok/sad/laugh/sleep`, miệng `rest/o/open/wide/sad`, cặp góc tay và độ lệch nhịp. Đặt lại trạng thái khi tua ngược. Không mở miệng theo phách. Phát âm theo nguồn được duyệt.
- Dùng `ageBand` là `preschool`, `child`, `adult` hoặc `unknown`. Mỗi bộ có mã kênh và tên bộ viết thường không dấu, dùng gạch ngang hoặc gạch dưới. Phiên bản dạng ba số. Lưu biến thể đã duyệt dưới phiên bản hoặc ID riêng, kèm trường `variant` nếu cần.
- `poses` là các bộ đối số thử của hàm pose. Bắt buộc có `idle`. Thêm nét mặt, miệng nghỉ và phát âm, tư thế hành động, chú ý độ vừa khung 1000 × 960 của ảnh kiểm tra.

```sh
node kid_mv/tools/characters.mjs save duong-dan-thu-muc-nguon
node kid_mv/tools/characters.mjs verify
```

Lệnh lưu không ghi đè phiên bản đã có. Lệnh xác minh dựng lại RGBA từng lớp, kiểm thứ tự và kích thước, đối chiếu PNG, biến đổi cục bộ và lớp hiện khi tua ngược. Cần xem khung WebGL thực trên máy đích để kiểm khử răng cưa và màu tổng hợp. Ảnh PNG dự phòng không thay thế nguồn vẽ.

## Sao lưu

Sao lưu cả `kid_mv/assets/local/`, mã nguồn thiết kế ban đầu, phiên bản CreorKit và phụ thuộc, hồ sơ quyền sử dụng, ảnh duyệt và khóa từng dự án. Giữ ít nhất hai bản riêng biệt và thử nạp lại khi không có dự án gốc. Git bỏ qua kho riêng. Khi chuyển máy, khôi phục kho trước khi mở một MV đã ghim.
