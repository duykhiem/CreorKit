# Đạo diễn theo lời và phách cho kid_mv

[Nhập nhạc và lời](kids-music.md) · [Căn mốc từ](kids-lyrics.md) · [Tư thế và tương tác](kids-animation.md)

Thêm `story` vào `song.json`, sau đó chạy `../../kid_mv/kit/.venv-music/Scripts/python.exe ../../kid_mv/kit/music_timeline.py` trong thư mục bài trên Windows. Trên macOS hoặc Linux dùng `../../kid_mv/kit/.venv-music/bin/python`. Mỗi lần chạy sẽ xây lại `timeline.json` và nhãn Audacity trong `markers.tsv`. Sửa nguồn ở `song.json` hoặc tệp lời. Dự án cũ không khai báo `story` giữ nguyên quy trình.

## Từ lời gốc đến bản nháp

Với nhạc Suno đã nhập kèm TXT hoặc LRC, giữ `audio`, `music`, `cast` và `shots` của bài. Thử ghép phần này vào gốc của `song.json`.

```json
{
  "story": {
    "auto": true,
    "aliases": {"mèo mun": "mun", "bé": "may"},
    "verbs": {"nhún nhảy": "dance", "khua": "paw"},
    "targets": {"lục lạc": "bell"}
  }
}
```

1. Chạy timeline rồi đọc `story.events` và `story.warnings`. Đối chiếu với phách, từ, khoảng dạo và đoạn lặp. Nghe lại để sửa mốc.
2. `auto` mặc định tắt. Khi bật, bộ dò khớp cụm từ nguyên vẹn có dấu, ưu tiên cụm dài. Ví dụ “Mèo mun khua lục lạc rồi ngủ” gợi ý hai sự kiện cho vai `mun`, hành động `paw` với đích `bell` rồi `sleep`. Mốc thứ hai lấy từ lúc bắt đầu từ “ngủ”. Nếu không có mốc từng từ, kit ước lượng bằng cách chia đều câu.
3. Các bảng trong [kids_story.py](../kit/kids_story.py) có sẵn một số con vật, động từ và đạo cụ tiếng Việt. Bổ sung hoặc ghi đè bằng ba bảng phía trên cho bất kỳ bài nào. Nếu chỉ có một vai loại `cat`, từ “mèo” mặc định dùng ID vai đó. Nếu không có loại tương ứng thì tên loại là gợi ý ID. Khi thiếu chủ thể, kit thử `music.singer`. Khi không nhận ra hành động, kit đề xuất `sing`.
4. Đây là khớp từ khóa cục bộ. Duyệt lại đại từ, phủ định, tên riêng, chủ thể và đối tượng, đặc biệt khi có nhiều vai trong một câu. Kiểm tra hành động tương thích với loại nhân vật và chọn góc, đường đi, đạo cụ cho từng vai. Một sự kiện khai báo tay theo `line` hoặc có khoảng diễn giao với câu sẽ thay toàn bộ bản nháp của câu đó. Viết đủ các hành động muốn giữ cho câu này.
5. Sau khi duyệt, có thể tắt `auto` và lưu các sự kiện đã chọn trong `story.events`. Dùng `line` và `word` thay cho giây tuyệt đối nếu còn sửa lời. Với bài không cung cấp lời, dùng giây từ đầu bản thu. Không cần tự tạo lời để kích hoạt hệ thống.

## Thử một lần chuyển vai

Ví dụ kỹ thuật 6 giây dùng đồng hồ 120 BPM. Để dùng khi làm video, thêm tên kênh đã xác nhận vào `channel`, dùng `scene.js` gọi `context.Kids.stage(context)`, thay lời và thời gian bằng dữ liệu của bài. Để dùng bản thu, thay `duration` bằng `audio` và chỉnh phách.

```json
{
  "channel": "",
  "duration": 6,
  "bpm": 120,
  "cast": {"mun": {"kind": "cat", "style": "cel"}, "nau": {"kind": "bird"}},
  "lyrics": [
    {"start": 0, "end": 3, "text": "Mèo nghe bạn gọi"},
    {"start": 3, "end": 6, "text": "Chim bay bên thềm"}
  ],
  "shots": [{"start": 0, "actors": {}}],
  "story": {
    "initial": {"greeted": false},
    "events": [
      {"id": "hello", "line": 1, "actor": "mun", "action": "listen",
       "set": {"greeted": true}, "changeAt": {"word": 3}, "exit": 4},
      {"id": "flight", "line": 2, "actor": "nau", "action": "fly",
       "enter": 1.5, "transition": "follow", "framing": "wide", "height": 0.3}
    ]
  },
  "paths": {
    "flightPath": [[1.5, 1500, 380], [3, 1030, 425], [5.9, 710, 380]]
  },
  "performances": [
    {"event": "hello", "path": [[0, 475, 715, 0.85]], "aim": "flightPath"},
    {"event": "flight", "path": "flightPath", "pose": {"scale": 0.72, "facing": -1}}
  ],
  "world": {"camera": [[0, 690, 490, 1.22], [2.6, 800, 450, 1], [5, 820, 380, 1.25]]}
}
```

Ở giây 2, chim đã xuất hiện cùng mèo. Từ giây 3, chim là vai chính. Mèo còn trên sân khấu đến trước giây 4. Đường máy riêng trong `world.camera` đi qua ranh giới lời. Điểm nhìn của mèo và đường bay của chim dùng chung `flightPath`. Để thực hiện hành động chạm, thay hành động bằng `paw`, đặt `contact`, khai báo `target` và dẫn `aim` tới đường đi của vật. Vẽ vật theo cùng đường đi trong callback.

## Hợp đồng dữ liệu

| Thuộc tính | Cách dùng |
|---|---|
| `id`, `actor`, `action` | ID sự kiện duy nhất, tên vai, hành động. Nên đặt ID ổn định để tham chiếu từ `performances[].event`. ID tự sinh theo thứ tự khai báo hoặc theo câu và hành động. |
| `line`, `start`, `end` | Câu đánh số từ 1, kể cả câu lặp. Mốc bắt đầu và kết thúc theo câu, có thể ghi đè từng mốc. Bỏ `line` thì phải cung cấp cả hai giây. |
| `enter`, `exit` | Khoảng hiện diện bao trùm khoảng diễn. Mặc định mở rộng mỗi phía một phách địa phương, giới hạn trong bài và thu gọn phần tự động nếu trùng cùng vai. Tất cả khoảng gồm đầu và loại trừ cuối. |
| `target`, `contact` | ID đích và thời điểm chạm trong khoảng diễn. Trong `performances`, đặt `aim` để có tọa độ thật. `target` tự nó chỉ là nhãn. |
| `set`, `changeAt` | Ghi đè các khóa trạng thái ở mốc cụ thể. Mặc định khi chạm hoặc lúc kết thúc diễn. Hai sự kiện cùng lúc không thể gán hai giá trị khác nhau cho cùng khóa. |
| `transition` | Nhãn chuyển, mặc định `handoff`. `cut` bỏ khoảng vào sớm tự động và cảnh báo chuyển vai thiếu giao nhau. Khi cần cắt ngay, cũng đặt `exit` của vai trước. Dùng `world.camera` để chỉ đạo đường máy cụ thể. |
| `framing`, `height` | Ý định bố cục và tỷ lệ chiều cao chủ thể trên khung. Dải gợi ý cho `wide` và `handoff` là 0,20–0,35, `action` 0,35–0,50, `medium` 0,50–0,65 và `close` 0,65–1. Tùy cảnh, có thể đi ngoài dải. Tỷ lệ dùng để kiểm tra kế hoạch, không ghi đè zoom của máy. |

Mốc sự kiện dùng giây tuyệt đối hoặc dạng `{"word": 3, "edge": "end", "offset": -0.05}` trong sự kiện có `line`. Từ được đánh số từ 1. Mặc định `edge` là `start`, `offset` là 0 giây. Giữ nguyên thứ tự `0 ≤ enter ≤ start < end ≤ exit ≤ duration`. Các đường đi và khóa camera tuyệt đối vẫn cần được đối chiếu nếu đổi mốc lời.

## Tua và kiểm tra

Trong callback của `Kids.stage`, đọc `story.active` để thấy các sự kiện đang hiện diện, `story.primary` cho hành động đang diễn và `story.values` cho trạng thái hiện tại. Ví dụ đặt `lamp.visible = story.values.greeted === true`. Trạng thái được tra từ ảnh chụp đầy đủ trong `TL.story.states`. Không cộng dồn giá trị theo khung.

`story.warnings` kiểm tra tỷ lệ dự kiến, mốc chạm không có đích, kết quả xảy ra trước tiếp xúc, hành động quá ngắn, cửa sổ một vai chồng nhau và chuyển vai liên tiếp không đủ một khung chung. Với máy riêng theo từng cảnh, đặt `continuous: true` trên cảnh sau để kiểm tra tâm và zoom có khớp cảnh trước hay không. Khi dùng đường máy toàn bài trong `world.camera`, kiểm tra này được bỏ qua.

`story.reviewFrames` cho chỉ số khung từ 0 ngay trước, tại và sau mốc bắt đầu, tiếp xúc và đổi trạng thái. Lấy chỉ số chia cho `fps` để xuất ảnh bằng `render.mjs still`. Kiểm tra thêm các mốc `action`, `contact`, `state` trong Audacity. Các kiểm tra dữ liệu chưa đo khoảng cách bàn chân với đạo cụ hay kích thước thực trên ảnh, nên cần xem khung và nghe nhạc trước khi chốt.

Chạy kiểm thử từ thư mục kid_mv bằng `python -B -m unittest kit.test.test_kids_story`. Bộ thử tạo dữ liệu riêng, có cả WAV, LRC lặp và TXT.
