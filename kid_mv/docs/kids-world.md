# Chuyển điểm nhìn và giữ không gian liên tục

Trong [MV thiếu nhi](kids-mv.md), chọn điều dẫn mắt người xem trước khi quyết định cách lia máy. Ví dụ, cáo nghe một tiếng chuông ở bên phải, nhìn sang, rồi thỏ bước vào. Máy mở khung đủ chỗ cho cả hai, theo ánh mắt cáo sang thỏ và dừng lại sau khi thỏ nhận lời. Mốc đổi câu hát có thể nằm ngay giữa cú lia.

## Thử với hai nhân vật

Đây là đoạn ghép vào `song.json` cho một bài dài ít nhất 4 giây. Giữ thông tin kênh, nhạc và lời của dự án. Dùng [scene.js mặc định](../examples/kids-mv/scene.js). Trong ví dụ, hai câu gặp nhau ở giây thứ 2. Từ giây thứ 1 đến trước giây thứ 3, cả hai nhân vật cùng tồn tại trên sân khấu. Tùy cỡ hình, một vai có thể còn ngoài mép khung.

```json
{
  "cast": {"cao":{"kind":"fox"}, "tho":{"kind":"rabbit"}},
  "shots": [{"start":0,"actors":{}}, {"start":2,"actors":{}}],
  "performances": [
    {"actor":"cao","start":0,"end":3,"path":[[0,500,690,0.7]],
     "pose":{"action":"listen","lookX":1,"view":"threeQuarter"}},
    {"actor":"tho","start":1,"end":4,"path":[[1,1500,690,0.7]],
     "pose":{"action":"wave","lookX":-1}}
  ],
  "world": {
    "landscape":{"seed":15},
    "anchors":{"trai":[500,515],"phai":[1500,500]},
    "camera":[
      {"at":0,"anchor":"trai","zoom":1.1},
      {"at":1,"anchor":"trai","zoom":1.1},
      {"at":2,"subjects":[
        {"anchor":"trai","w":260,"h":350},
        {"anchor":"phai","w":230,"h":380}
      ],"ratio":0.32},
      {"at":3,"anchor":"phai","zoom":1.05},
      {"at":4,"anchor":"phai","zoom":1.05}
    ],
    "windows":{"chuong":{"start":1.4,"end":2.5,"lead":0.35,"tail":0.6}}
  }
}
```

Các mốc đều tính bằng giây tuyệt đối từ đầu bản nhạc. `performances` điều khiển vai qua nhiều cảnh. Mỗi khóa của `path` có dạng `[giây,x,y,tỷ lệ]`, vị trí gốc của hai vai trong ví dụ ở chân. Chọn tọa độ **tâm hình** cho camera và hộp bao, thường cao hơn chân nửa chiều cao nhân vật. Đặt điểm vào và ra ngoài khung hoặc sau vật che để tránh nhân vật xuất hiện đột ngột. Với bài dài hơn, viết tiếp đường máy và các màn diễn.

## Camera và tỷ lệ

- Thư viện [world.js](../kit/web/kids/world.js) dùng Three.js có trong kit. Khi có `world.camera`, toàn bài dùng chung đường máy theo trường này. Bỏ nó để quay lại `camera` và `toCamera` từng cảnh. Hệ tọa độ dùng khung thiết kế 1600×900, x tăng sang phải, y tăng xuống, không giới hạn ở mép khung đầu.
- Mỗi mốc nhận `[at,x,y,zoom]` hoặc `{at,x,y,zoom}`. Có thể thay x,y bằng tên `anchor` kèm độ lệch `dx,dy`. Zoom mặc định 1 ở mốc dạng đối tượng. Thời gian phải tăng nghiêm ngặt. Trước mốc đầu và sau mốc cuối, máy giữ vị trí gần nhất.
- Đường nội suy Hermite đơn điệu theo từng trục có vận tốc liên tục, kể cả khi các mốc cách nhau không đều. Đặt `stop:true` để dừng ở một mốc, lặp lại cùng tọa độ ở mốc sau để giữ máy. Đặt `cut:true` ở mốc đích để giữ khung trước rồi cắt thẳng qua. Một cú lia cần xuyên qua hai cảnh chỉ cần đặt các khóa trước và sau ranh giới.
- Dùng `subjects` để tự tính tâm và độ phóng. Mỗi phần tử xác định một hộp bao ở **thời điểm đặt khóa**, gồm tâm x,y hoặc tên neo, bề rộng w và chiều cao h sau khi đã nhân tỷ lệ nhân vật. Để w trống nếu chỉ biết h. Vị trí của vai trong `cast` không tự cập nhật hộp này. Thêm hộp cho đạo cụ và điểm đến khi cần chừa đường chạy. Không đưa chi tiết trang trí vào phép căn khung.
- `ratio` mặc định 0,35, là tỷ lệ mong muốn của vật cao nhất so với chiều cao hình. Máy tự nới khung nếu cả nhóm không vừa với lề `padding` mặc định 0,08 mỗi cạnh. Có thể bắt đầu ở 0,20–0,35 cho chuyển cảnh, 0,35–0,50 cho động tác, 0,50–0,65 cho hát, trên 0,65 cho cận cảm xúc. Muốn chủ ý cắt một phần nhân vật, dùng zoom trực tiếp.
- Bật `world.landscape` bằng `{}` để thay phông hữu hạn bằng [các lớp nền lặp theo chiều ngang](../kit/web/kids/panorama.js). Có thể ghi đè `seed,sky,haze,lawn,grass,hill,flower`. Kiểm mép trên và dưới khi zoom dưới 1 hoặc khi lia dọc nhiều. Với phông riêng, `Kids.tileLayer(parent,art,{z,paint,width:2048,top:-450,height:1800,speed:1})` trả về hàm gọi mỗi khung với `(xCamera,zoom)`. Vẽ hai mép khớp nhau trong hàm `paint(c)`. Giới hạn 256 ô trong một lần nhìn để tránh lặp vô hạn vì sai kích thước.

## Điều khiển đạo cụ từ scene.js

`world.windows` chỉ cung cấp thời gian cho callback. Muốn hiện một đạo cụ, cần vẽ nó và áp dụng giá trị trả về. Với ví dụ trên, có thể thêm vòng sáng minh họa nhịp chuông.

```js
export function build(context) {
  return context.Kids.stage(context, ({root,world,art,brushes,group})=>{
    const [x,y]=world.point('phai',-310,-130);
    const ring=group(root,x,y);
    art(ring,305,-56,-56,112,112,c=>{
      brushes(c).oval(0,0,46,46,null,'#ffad36',0,7);
    });
    return ({t})=>{
      const cue=world.window('chuong',t);
      ring.visible=cue.visible;
      ring.scale.setScalar(0.2+cue.weight*(1+0.12*Math.sin(cue.local*12)));
    };
  });
}
```

Mỗi cửa sổ có một tên duy nhất. Cũng có thể khai báo mảng `[{id,start,end,lead,tail}]`. Khoảng hiện bắt đầu ở `start-lead` và kết thúc ngay trước `end+tail`. Trường `local` bằng t trừ start, âm trong đoạn vào. `phase` là hidden, enter, active hoặc exit. `weight` thay đổi mềm 0 → 1 → 0, giữ 1 trong khoảng hoạt động. Khi không có lead hoặc tail, đầu tương ứng đổi trực tiếp.

### Hàm dùng chung

| API | Kết quả |
|---|---|
| `Kids.createWorld(config)` | Tạo bộ điều khiển riêng. Callback mặc định đã nhận `world` từ cấu hình của bài. |
| `world.point(name,dx,dy)` | Tọa độ [x,y] của điểm neo cộng độ lệch. |
| `world.cameraAt(t)` | [x,y,zoom] ở giây t. Nếu `world.hasCamera` là false thì dùng `frame` trong callback để lấy đường máy từng cảnh. |
| `world.apply(cam,t)` | Đặt camera trực giao Three.js và cập nhật các ma trận. `Kids.stage` đã làm bước này khi có đường máy chung. |
| `Kids.frameSubjects(boxes,{ratio,padding})` | Tính [x,y,zoom] từ danh sách hộp. Có thể dùng hộp chuyển động khi gọi bằng mã. |
| `Kids.inspectFrame(frame,boxes,{padding,maxRatio})` | Danh sách cảnh báo `edge` khi chạm lề hoặc `large` khi quá tỷ lệ, mặc định 0,65. |
| `Kids.handoff(t,start,end)` | Trọng số 0–1 theo Three.js smootherstep. |
| `Kids.handoffCamera(t,start,end,from,to,wide)` | Nội suy hai bộ [x,y,zoom], tùy chọn khung chung `wide` tại giữa đoạn. Có thể truyền đích tính lại mỗi khung. Nếu tự thay camera bằng callback, cần cập nhật cả các lớp phông theo máy mới. |
| `Kids.parallax(frame,factor,origin)` | [dx,dy] cộng vào vị trí gốc của lớp vẽ. Mốc mặc định [800,450]. Hệ số 0 đi theo tịnh tiến máy, 1 đứng trong thế giới, trên 1 trượt nhanh ở tiền cảnh. |

## Kiểm tra hình học và tua ngược

Từ thư mục dự án đã chạy `music_timeline.py`, dùng lệnh dưới đây. Chỉ chạy với dự án tin cậy vì chương trình thực thi `scene.js` trên máy.

```sh
node ../../kid_mv/kit/kids_qa.mjs
node ../../kid_mv/kit/kids_qa.mjs inspect 1.97 2 2.04
node ../../kid_mv/kit/kids_qa.mjs --strict
```

[kids_qa.mjs](../kit/kids_qa.mjs) ghi đè `kids-qa.json` trong thư mục bài. `inspect` chỉ in mẫu tại giây yêu cầu. `--strict` trả mã 1 khi có cảnh báo. Lệnh lấy mẫu trước, đúng và sau các mốc camera, cảnh, đường đi, hoạt động và tiếp xúc, cộng một số khung ngẫu nhiên có seed cố định. Với mốc nằm giữa hai khung, dùng khung đầu tiên đạt hoặc vượt mốc. Mỗi mẫu được so lại sau khi xáo thứ tự tua.

- `samples` chứa camera và hộp bao vai do `cast` quản lý. Tâm x,y và kích thước w,h là tỷ lệ so với toàn khung, tính từ góc trên trái. Hộp là ước lượng trên các lớp hình đã bỏ lề trong suốt. Chưa xét che khuất bởi lớp khác hoặc độ dễ đọc của nét. Đạo cụ tự thêm ngoài vai sẽ không có hộp riêng.
- `warnings` liệt kê `actor-not-in-frame` hoặc `height` khi giữa sự kiện không thấy vai hoặc lệch quá 15 điểm phần trăm so với `event.height`. `camera-jump` chỉ dịch chuyển tâm hơn 10% theo chuẩn hóa khung hoặc thay đổi zoom theo log quá 0,1 giữa hai khung liền nhau. `actor-jump` đánh dấu tâm hộp nhảy hơn 16% theo chuẩn hóa. Đánh dấu `cut:true` ở khóa đích hoặc dùng `transition:"cut"` ở sự kiện để báo cú cắt có chủ ý.
- Với `story.events[].contact`, đặt `target` trùng tên một đường trong `paths`, một điểm `world.anchors` hoặc `shot.targets` theo thứ tự ưu tiên đó. Đặt thêm `contactAnchor` bằng tên khớp, ví dụ `paw`, `mouth` hoặc `rightHand`, để đo chính xác điểm chạm. Nếu bỏ trống, chỉ đo khoảng cách tới hộp bao. `contacts[].screenGap` tính theo đơn vị khung 1600×900. Vượt 32 đơn vị sẽ báo `contact-gap`. Đích tùy biến chỉ có trong callback có thể báo `unresolved-contact`.
- `seek-mismatch` cho biết camera hoặc ma trận, thứ tự vẽ, độ mờ của các mesh đang hiện thay đổi khi tua. Đây là kiểm tra hình học trước kết xuất. Vẫn cần xem các khung thật và nghe thử nhạc để đánh giá độ mượt.

Kiểm thử thư viện ở gốc repo với `node --test kid_mv/kit/test/world.test.mjs kid_mv/kit/test/world-qa.test.mjs`.
