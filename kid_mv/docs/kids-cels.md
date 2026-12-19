# Vẽ nhân vật theo dáng trong kid_mv

Dùng một hình vẽ liền mạch cho mỗi tư thế. Giữ hình đó cho đến khi hành động cần thay đổi. Tư thế nét mặt, vị trí trong thế giới và đường đi của máy quay có đồng hồ riêng. Cách tổ chức này dựa trên nguyên tắc giữ hình giữa các lần thay bản vẽ trong [tài liệu OpenToonz](https://opentoonz.readthedocs.io/en/latest/drawing_animation_levels.html). Các dáng vẽ là mã gốc trong [cels.js](../kit/web/kids/cels.js). Không cần cài OpenToonz.

## Dùng ngay với Claude và Codex

> Đọc docs/kids-mv.md và docs/kids-cels.md. Đọc nhạc, TXT/LRC của bài và tạo story.events. Dùng style cel, mỗi con có dáng và tỉ lệ riêng. Với mỗi cảnh chuyển, chỉ rõ vật dẫn mắt, thời điểm nhân vật sau xuất hiện và lúc máy chuyển sang nhân vật đó. Lập đường máy world.camera và đường đi performances. Đặt fps 60, delivery playback, grain false. Cho xem khung mở, khung hành động và cận biểu cảm trước khi dựng toàn bài. Khi đã duyệt, dựng rồi ghép đúng bản nhạc từ giây 0.

Ví dụ tối thiểu sau dùng [scene.js có sẵn](../examples/kids-mv/scene.js). Điền tên kênh, thay duration bằng audio khi có bản thu. Nhân vật có thể tiếp tục diễn qua mốc đổi câu. Chỉ cần thêm callback vào scene.js nếu bài cần đạo cụ, cảnh trí hoặc hành vi riêng.

```json
{
  "channel": "",
  "duration": 5,
  "bpm": 120,
  "fps": 60,
  "delivery": "playback",
  "grain": false,
  "cast": {
    "meo":{"kind":"cat","style":"cel"},
    "ong":{"kind":"bee","style":"cel","delay":0.7}
  },
  "shots":[{"start":0,"actors":{}},{"start":2.5,"actors":{}}],
  "world":{
    "landscape":{"seed":9},
    "camera":[[0,610,480,1.12],[1.4,610,480,1.12],[2.5,960,428,1],[4.2,1630,395,1.23]]
  },
  "story":{
    "initial":{"found":false},
    "events":[
      {"id":"listen","actor":"meo","action":"listen","start":0,"end":2.5,"exit":4,"height":0.36},
      {"id":"fly","actor":"ong","action":"hover","enter":0,"start":2.5,"end":5,
       "changeAt":3.2,"set":{"found":true},"height":0.25,"framing":"wide"}
    ]
  },
  "paths":{"beeFlight":[[0,-360,254,0.48],[1.6,460,275,0.48],[2.7,1000,378,0.48],[4.3,1640,490,0.56]]},
  "performances":[
    {"event":"listen","path":[[0,505,674,0.84]],"aim":"beeFlight",
     "pose":{"view":"threeQuarter","keys":[{"at":1.8,"mood":"joy"}]}},
    {"event":"fly","path":"beeFlight","pose":{"action":"hover","view":"profile","shadow":false}}
  ],
  "music":{"lipSync":{"enabled":true,"policy":"sources"}},
  "voiceEvents":[{"source":"animal_call","origin":"mouth","emitter":"meo","start":0.7,"end":0.86,"shape":"open","visible":true,"status":"confirmed"}]
}
```

## Chọn cách điều khiển

Sau khi tạo timeline, chạy `node ../../kid_mv/kit/render.mjs faces mat` trong dự án. Bộ dựng xuất hai ảnh PNG cho mỗi nhóm tối đa bốn vai, ví dụ `mat-1-rest.png` và `mat-1-wide.png`. Ba hàng lần lượt là góc chính diện, ba phần tư và nghiêng. So vị trí mắt, mũi và miệng giữa hai bảng trước khi xem nhân vật diễn trong bối cảnh thật. Lệnh này đọc dàn vai trong timeline, chỉ kiểm nhân vật của thư viện.

- Tám loài gồm duck, bird, cat, pig, mouse, rooster, bee, dinosaur dùng cel mặc định. Chọn [style rig](kids-animals.md) nếu cần khớp tay vươn chính xác tới một vật thể bất kỳ. Bé, cáo và thỏ giữ bộ dáng riêng của chúng.
- Mỗi vai có một gốc đặt dưới chân, trục y hướng xuống. Dùng view front, threeQuarter hoặc profile và facing bằng 1 hoặc −1. Mức độ xoay khác nhau tùy loài. Đặc biệt gà và chim có thể quay mặt về trước trong khi thân vẫn nghiêng.
- Đường đi path chứa các mốc tuyệt đối tính từ đầu nhạc. Mỗi mốc gồm giây, x, y, và scale nếu cả đường cùng dùng scale. Nội suy Hermite giữ vận tốc qua mốc trung gian khi đi cùng hướng. Đặt linear bằng true cho đường đi khai báo trực tiếp nếu cần vận tốc hằng theo từng đoạn. Để dừng, lặp vị trí ở hai thời điểm.
- Trường pose.keys[].at dùng số giây từ lúc vai xuất hiện trong performance, kể cả thời gian vào sớm. Hành động có thể thay đổi ngay giữa một câu. Đặt aim trỏ vào đường đi của vật để lấy hướng mắt. Chỉnh lookX và lookY trong khoảng −1 đến 1 khi cần.
- Với swim, fly, hover, run, walk và hop, điều khiển đường đi trong thế giới bằng path. Chân hoặc cánh có một số dáng vẽ giữ trong nhiều khung. Cơ thể và máy vẫn lấy mẫu mỗi khung nếu bỏ poseFps. Kiểm tra hướng đi và đặt điểm đổi hướng khi nhân vật chậm lại.
- Với mèo paw, heo eat hoặc yawn, gà crow và khủng long roar, điều khiển sức diễn bằng effort từ 0 đến 1. Nếu có event.contact và không đặt effort, bộ dựng tăng sức diễn tới thời điểm chạm rồi hạ xuống trong 0,35 giây mỗi phía. Dùng các khóa effort để lấy đà và giữ dáng lâu hơn. Heo sleep là tư thế riêng.
- Khi đặt đạo cụ, gọi cast.get(id).point('paw') hoặc point('mouth') trong callback để lấy mốc ước lượng. Kiểm tra hình thật tại ba thời điểm trước, đúng và sau khi chạm. Kiểu cel không giải bài toán khớp ngược. Có thể đưa vật theo vị trí chân, tính khoảng cách từ tâm vật đến bề mặt hoặc vẽ thêm tư thế.
- Dùng mood joy để giữ mắt cười, sleep để khép mắt. Trong dự án mới chỉ mở miệng với [nguồn âm được xác nhận](kids-lyrics.md). Các mức miệng là hình thay thế, không phải đọc khẩu hình chuẩn âm vị. Kiểm tra chính diện với mắt nằm hai phía hợp lý của mũi, góc ba phần tư với mắt xa còn trong đường viền và góc nghiêng với một mắt thấy rõ. Kiểm tra cả lúc há miệng.
- Dùng [Story Director](kids-story.md) để căn sự kiện theo câu và [World Engine](kids-world.md) để căn máy, chọn cỡ hình và kiểm tra bằng kids_qa.mjs. Đọc [hướng dẫn phát lại](kids-playback.md) trước khi dựng thử và [ghép nhạc](kids-mux.md) sau khi kết xuất.

## Mở rộng một loài

Trong drawCel, vẽ đường bao riêng rồi đặt mắt, mũi, miệng theo cùng góc. Cập nhật các điểm neo khi đổi dáng. Xác định số trạng thái rời rạc trước khi thêm tham số vào khóa lưu hình. Tránh đưa thời gian thực hoặc tọa độ liên tục vào khóa vì số texture sẽ tăng theo thời lượng. Đăng ký loài và hành động trong animals.js, thêm lựa chọn kiểu vẽ được hỗ trợ vào index.js và kiểm thử các góc với `node --test kid_mv/kit/test/cels.test.mjs`.
