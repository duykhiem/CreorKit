# Dàn cảnh và chuyển vai trong MV thiếu nhi

Khi Claude hay Codex đã chọn mạch truyện, hãy hình dung một em bé xem đoạn phim tắt tiếng. Sau mỗi câu, em có đoán được ai sắp làm gì, ở đâu và vì sao không? Nếu em phải tìm nhân vật mới ở góc khác của màn hình, hãy để nhân vật trước báo hiệu bằng mắt, chuyển động hoặc một đồ vật.

## Tầm vóc và phối cảnh

Chốt chiều cao của từng vai trên cùng một mặt sàn, rồi dàn đường đi và chọn cỡ máy. Dùng tuổi, loài và quan hệ để đọc rõ vai kể cả khi tắt âm. Với thành viên cùng loài trong `families`, khai báo `ageBand` hoặc `safety.ages`. Director mặc định cho vai trưởng thành cao 1,65 lần bé. Mức tối thiểu 1,4 là quy ước tạo hình của kit. Hai vai cùng tuổi hoặc khác loài không tự ghép cặp.

Khi một vai tiến về máy hoặc lùi xa, ghi mốc chân vào `perspective` ở cấp ngoài của `direction.json`. Ví dụ mẹ đi từ sân vào nhà trong khi bé đứng trên thảm.

```json
{
  "perspective": {
    "horizonY": 270,
    "nearY": 760,
    "actors": {
      "kit": {"height": 305, "ground": [[0,760]]},
      "mom": {"height": 518, "ground": [[0,438],[3,553],[8,760]]}
    }
  }
}
```

- Hệ tọa độ sân khấu 1600 × 900, Y tăng xuống dưới. `height` ở đây là chiều cao chuẩn ở mặt sàn gần khi máy quay 1×. `beats[].height` là tỉ lệ cỡ khung mong muốn tại mặt phẳng đó. Để máy đủ rộng cho cả gia đình. Tránh zoom bù theo từng bước khiến người từ xa trông lớn sẵn.
- Mỗi mốc `ground` là cặp giây tuyệt đối và Y của điểm đặt chân trên mặt đất. Các mốc phải tăng theo thời gian và nằm dưới đường chân trời. Sân khấu nội suy mềm, giữ mốc đầu và cuối ở ngoài khoảng di chuyển. Hệ số phối cảnh bằng `(groundY - horizonY) / (nearY - horizonY)`. Áp dụng một lần trước zoom chung. Không đổi độ lớn khi chỉ đi ngang. Nếu bỏ `ground`, giữ đường đi Y cũ và tầm vóc chuẩn.
- Tách chuyển động nhún, nhảy và bay khỏi khoảng cách. Khi đã đặt `ground`, truyền `lift` dương cho độ nâng khỏi sàn trong `rig.pose`. Vai dùng phối cảnh lấy tỉ lệ từ hồ sơ kể cả khi cảnh riêng truyền `scale`. Với dáng riêng, đo chiều cao thật của nét vẽ ở scale 1 gồm hệ số của bộ nhân vật rồi ghi `drawingHeight`. Ghi `footOffset` nếu bàn chân thấp hơn gốc hình. Cảnh tự vẽ ngoài rig có thể dùng `Kids.depthFactor(TL.perspective, groundY)`.
- Xem ảnh lúc xa, giữa đường và đứng cạnh nhau. Kiểm đường chân, bóng, tầm mắt, cỡ đầu và điểm chạm tay. Mẹ có thể trông nhỏ hơn bé lúc ở xa. Khi về cạnh bé phải thấy rõ chênh lệch. Chạy QA với `--strict`. `perspective-height` báo nét vẽ lệch hơn 24% so với dự kiến. `perspective-family` báo tỉ lệ sau khi loại ảnh hưởng khoảng cách và zoom thấp hơn 1,4. Kiểm tra lại các tư thế cúi hoặc nằm trước khi thay đổi hồ sơ.

## Từ lời hát đến hành động

1. Đánh dấu lúc khán giả cần thấy **kết quả**. Với câu kể về quả bóng lăn đi, có thể cho mèo nhìn bóng ở phách lấy đà, chạm bóng ở từ nhấn, rồi mở khung để thấy người đón. Đừng để máy đã quay sang người đón trước khi thấy cú chạm.
2. Vẽ sơ đồ trái phải. Cho hai vai trò chuyện ở cùng `location`. Đặt mèo bên trái nhìn phải và thỏ bên phải nhìn trái. Giữ quan hệ này khi đổi cỡ hình. Chỉ chuyển sang địa điểm mới khi có lý do trong bài.
3. Chọn thứ dẫn mắt qua ranh giới hai câu. Đặt `transition` **trên câu đến**. Viết cả phản ứng của người đón, chẳng hạn thỏ đang lắng nghe bỗng nhảy lên. Nếu cùng vai vẫn làm một động tác thì cứ giữ máy.
4. Chừa thời gian xem kết quả. Khi hát lặp nhanh, giữ hai vai trong một khung và đổi phản ứng. Lần điệp khúc sau có thể đổi người dẫn, cho vật quay lại hoặc cho khán giả thấy một thay đổi lớn hơn.

Cách bố trí này vận dụng nguyên tắc giữ trục và nối hướng nhìn trong [hướng dẫn dựng liên tục của Adobe](https://www.adobe.com/creativecloud/video/hub/ideas/what-is-continuity-editing-in-film.html) và nối hành động trong [tài liệu sản xuất hình ảnh của Breda University of Applied Sciences, trang 75](https://virtualproductionsgathering.buas.nl/wp-content/uploads/2023/10/VPKnowledgeBase.pdf#page=75). Các mốc và tỷ lệ dưới đây là lựa chọn thử nghiệm của CreorKit.

## Dẫn mắt và giữ logic khi đoán

Với `transition: "gaze"` ở lượt đến của một vai khác, bộ dàn cảnh cho vai trước nhìn sang trước khi máy bắt đầu chuyển, sớm tối đa 0,24 giây. Đạo cụ `target` nếu có vẫn được ưu tiên. Kiểm tra tư thế đang nghe và ánh mắt của cả hai theo khung thực, nhất là khi vai bị lật ngang hoặc tự thay cách vẽ.

Trong một chuỗi đoán, giữ nguyên các dấu hiệu đã học. Ví dụ dưới là hai đoạn trong `beats`. Mèo thứ hai phải thỏa dấu hiệu lông trắng, thay đổi màu mắt để bé tự đối chiếu.

```json
[
  {"actor":"first","action":"listen","start":0,"end":2,
   "clue":{"key":"fur","value":"white","candidate":{"fur":"orange"}},
   "framing":"close"},
  {"actor":"second","action":"listen","start":2,"end":4,"transition":"cut",
   "clue":{"key":"iris","value":"blue","candidate":{"fur":"white","iris":"brown"}},
   "detail":{"x":0.1,"y":0.7,"ratio":1.45}}
]
```

Khai báo hai vai dạng mèo trong cast. Dùng `clue.key` cho thuộc tính cần nhận ra, `value` cho đáp án, `candidate` cho các đặc điểm đang nhìn thấy. `clue-continuity` nhắc khi ứng viên bỏ mất dấu hiệu đã biết. Không đổi loài ngay từ đầu khiến lộ đáp án.

`detail` điều khiển máy cận trong khoảng ngắn, phù hợp lúc mắt hoặc mũi là manh mối. Đơn vị là chiều cao mẫu. Từ giữa chân, `x` tính theo chiều đang quay mặt (−0,5 đến 0,5), `y` hướng lên (0 đến 1), `ratio` là chiều cao toàn thân so với khung (1 đến 2,5) cho phép cắt bớt thân. Đây là mốc ước lượng. Kiểm vị trí thực trên hình rồi trở lại cảnh trung để thấy phản ứng. Máy tự viết trong scene.js hoặc camera riêng sẽ thay thế máy do Director tính.

## Ví dụ hai vai, một quả bóng

Thử đoạn `direction.json` dưới đây với bài kiểm thử dài 9 giây, có `cat` và `rabbit` trong dàn vai. Khi có lời thật, ưu tiên `line` và mốc từ theo [hướng dẫn kịch bản](../kids-story.md) để mốc tự đi theo lúc căn lại lời.

```json
{
  "version": 1,
  "beats": [
    {"id":"go","actor":"cat","location":"garden","action":"paw",
     "start":0,"end":3,"target":"ball","contact":1.8,"facing":1},
    {"id":"don","actor":"rabbit","action":"listen","mood":"surprise",
     "start":3,"end":6,"target":"ball","transition":"relay","facing":-1},
    {"id":"mung","actor":"rabbit","action":"hop","mood":"joy",
     "start":6,"end":9,"transition":"hold","facing":-1}
  ]
}
```

Ở giây 1,8, kiểm chỗ tiếp xúc. Ở giây 3, cả hai vai và quả bóng phải đọc được trong khung chung. Sang câu cuối, thỏ vẫn đứng về phía cũ. Đây là ví dụ nối vật bằng đường cong. Muốn bóng nảy và lăn đúng mặt đất thì cần chỉnh thêm quỹ đạo riêng.

## Khi nào dùng từng chuyển cảnh

| `transition` | Gợi ý cho người viết và cách máy hoạt động |
|---|---|
| `auto` hoặc bỏ trống | Chọn theo vai, khoảng cách, động tác, vật và địa điểm. Kiểm tra lại xem lựa chọn có đúng ý câu hát. |
| `hold` | Cùng vai tại cùng chỗ, tiếp tục diễn. Giữ nguyên cả `framing` và `height` để tránh đổi cỡ máy. |
| `gaze` | Cho vai cũ nhìn sang phía sắp có phản ứng. Khung chung lệch nhẹ về người đón. Đặt `facing` bằng 1 khi nhìn phải hoặc -1 khi nhìn trái. |
| `relay` | Câu trước cần có `target`. Máy mở khung theo đường chuyền cong. Dùng cùng mã vật khi vai sau còn dõi theo nó. Tránh chuyền vật cố định như cửa nhà, chọn `gaze` hoặc `handoff` trong trường hợp đó. |
| `handoff` | Mở ra khung chung rồi thu về vai mới. Hợp với đối đáp cùng địa điểm. |
| `follow` | Theo đường đi, bay hay bơi, giữ khoảng trống phía trước. Khi đổi vai, máy đi qua khung chung. |
| `reveal` | Mở rộng để lộ điểm đến rồi mới tập trung vào vai mới. Thử với hai địa điểm kề nhau. |
| `cut` | Cắt dứt tại `start`. Dùng khi đổi thời gian, đi quá xa hoặc cùng một vai phải sang ngay địa điểm khác. |

## Cỡ hình và giới hạn tự động

- [Bộ dàn cảnh](../../kit/director_blocking.py) tính theo khung 1600 × 900. Trục x hướng sang phải, y hướng xuống. `location` bỏ trống kế thừa vị trí trước, mặc định đầu tiên là `meadow`. Mỗi địa điểm có một mốc trong `world.anchors`. Mỗi cặp địa điểm và vai có vị trí riêng theo thứ tự xuất hiện. Chuyển động chỉ dịch quanh vị trí ấy để giảm va vào bạn diễn.
- `height` là phần chiều cao khung mong muốn. Khởi đầu với `wide` 31% cho di chuyển, `action` 42,5% cho động tác, `medium` 55% cho hát và `handoff` 29% cho trao lượt. Dành `close` 71,5% cho một nét mặt quan trọng. Bộ dựng ước tính theo dáng cơ bản. Tai, cánh, đuôi hay cú nhảy có thể vượt ra ngoài dự tính.
- Với các câu dưới 1,25 giây chưa chỉ định cỡ hình, máy ưu tiên khung chung để tránh lia qua lại liên tục. Mốc chuyển tự động có thể bắt đầu trong 38% cuối câu cũ và kết thúc trong 38% đầu câu mới, tối đa 1,65 giây mỗi phía khi hai câu liền nhau. Với cú chạm rất muộn, hãy xem lại tốc độ vật sau khi rời tay.
- `start` và `end` giới hạn hành động, `enter` và `exit` giới hạn lúc vai có mặt trên sân khấu. Các vai được giữ trong cùng cú máy để không bật xuất hiện giữa khung. Có thể thu hẹp hai mốc sau nếu vai phụ làm rối hình, ưu tiên lúc đã khuất. Hai đoạn của cùng một vai không được chồng nhau. Khi quay lại cùng vai ở một nơi khác, dùng `cut` nếu thấy nhân vật nhảy vị trí.
- `contact` mặc định ở 60% động tác `paw`, `eat`, `hover` có đích. Vị trí chỉ ước tính theo hình vẽ. Hai đạo cụ khác nhau phải có hai mã riêng trong `props`. Lặp mã tạo một đường đi xuyên suốt giữa các lần dùng.

## Kiểm tra trước khi duyệt

Đọc `story.events`, `transitions`, `paths` và `world.camera` đã biên dịch. Xem khung ở `contact`, trước, đúng và sau `at` rồi xem cả đoạn theo nhạc. Kiểm miệng và mắt, tay với đạo cụ, hướng nhìn, chiều di chuyển và khoảng trống cho tai. Dùng [kiểm tra hình học](../kids-world.md) để phát hiện vai lọt ngoài khung hoặc nhảy giữa hai khung. Với dự án tin cậy, có thể kiểm ví dụ trên từ thư mục bài.

```sh
node ../../kid_mv/kit/kids_qa.mjs inspect 1.8 2.9 3 3.1 4.14 6
```

Nếu cần tránh che khuất hoặc giữ lâu hơn, sửa các mốc gốc trong `direction.json`. Có thể cung cấp toàn bộ `camera` theo [đường máy thủ công](../kids-world.md). Đặt lại `cut:true` ở khóa đích nếu có cắt. Khi chỉ định đường máy riêng, phải tự kiểm lại tỷ lệ từng vai và khung chung.
