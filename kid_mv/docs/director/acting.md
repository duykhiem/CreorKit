# Chỉ đạo diễn xuất theo lời và phách

Ở mỗi cụm câu, điền “Ai muốn gì? Vừa nhận ra điều gì? Làm gì để người xem biết? Ai nhìn thấy và đáp lại?”. Vẽ ba dáng nhỏ trước khi đặt khóa. Dáng chờ, dáng hành động và dáng sau khi thấy kết quả phải phân biệt được khi bỏ màu, lời và hiệu ứng.

## Tạo hình gia đình

Đọc lời và kịch bản để xác định nhân vật nào có quan hệ huyết thống. Một cách xưng hô hay hai nhân vật cùng loài chưa đủ để kết luận. Dành ít nhất một nét nổi bật cho từng nhóm, ưu tiên màu lông, tóc hoặc mắt. Nếu lời hát mô tả màu khác nhau, giữ màu trong lời và chọn một điểm chung khác như hình tai hoặc chỏm tóc. Hãy chọn nét giúp bé nhận ra gia đình ở cỡ cảnh trung.

Ví dụ dưới đây là phần khai báo trong `direction.json`. Mỗi ID phải có trong `cast` của bài hoặc của bản đạo diễn. Vai chỉ xuất hiện trong hình cũng có thể tham gia.

```json
{
  "cast": {"be": {"kind": "cat"}, "me": {"kind": "cat"}},
  "families": {
    "Nhà Mây": {
      "palette": {"fur": "#fffdf5", "iris": "#249ded", "nose": "#ff8393"},
      "members": {
        "be": {"role": "con", "age": "nhỏ", "styling": "má tròn, khăn đỏ", "temperament": "tò mò, hay nhún chân"},
        "me": {"role": "mẹ", "age": "trưởng thành", "styling": "cao hơn, nơ tím", "temperament": "dịu dàng, cúi xuống đón con"}
      }
    }
  }
}
```

Khi biên dịch, Director điền các màu còn thiếu vào `timeline.cast`. Màu riêng của từng vai được giữ lại và báo nếu khác bảng chung. Dùng mã `#RRGGBB`. Nhân vật vẽ theo dáng hỗ trợ `fur` và `iris`, mèo và chuột còn dùng `nose`. Vai người dùng `skin` và `hair`. Với hình tự vẽ, lấy màu từ `TL.cast[id]` trong `scene.js` và dùng trường phù hợp với cách vẽ.

Chỉ chia sẻ những nét cần thiết. Với mỗi vai, chuyển `age`, `styling` và `temperament` thành tỉ lệ đầu so với thân, phụ kiện và nhịp hành động phù hợp câu hát. Các mô tả này hướng dẫn agent dàn dựng. Kiểm lại bằng ảnh hai nhân vật cạnh nhau. Khi tắt tiếng và bỏ tên, bé có nhận ra họ là người nhà và phân biệt từng vai được không?

## Chọn nét chính

[Dana Boadway-Masson](https://www.animationmentor.com/blog/choosing-the-best-poses-for-your-acting-shot/) gợi ý chọn dáng lớn theo ý của câu rồi mới thêm cử chỉ nhỏ. Áp dụng cho bài hát bằng cách khoanh **một điểm nhấn chính cho mỗi ý**. Một ý có thể kéo qua hai câu. Để vai phụ lắng nghe hoặc đứng yên khi vai chính đổi dáng. Chỉ đổi máy khi cần thấy thông tin khác.

| Ý trong lời | Dáng chuẩn bị | Điểm nhấn | Dáng sau và hướng nhìn |
|---|---|---|---|
| Nghe tiếng lạ | Dừng chân, mắt tìm nguồn | Nghiêng đầu về phía tiếng | Giữ đầu, để bạn hoặc vật đi vào khoảng trống |
| Rủ bạn | Nhìn bạn rồi nhìn khoảng chơi | Thỏ vẫy hoặc bé chỉ tay | Bạn bước đến, người rủ nhường chỗ |
| Cùng làm theo | Một vai làm mẫu, vai kia quan sát | Ngừng một khoảng cho trẻ đoán | Vai kia đáp bằng động tác đó ở lượt kế |
| Vỗ về | Hạ vai, thu nhỏ bước | Chậm lại trên nốt ngân | Vai nghe dịu xuống, máy ổn định |
| Bất ngờ vui | Thu người, mắt hướng đích | Bật lên khi âm nhấn tới | Tiếp đất, nhìn kết quả rồi mới cười |

Dùng [bộ dáng](../kids-cels.md) đúng loài. Cho vịt bơi, chim bay, ong lơ lửng, mèo khều và thỏ vỗ tay khi phù hợp. Nếu cần tiếp xúc, đưa vật tới vị trí bàn chân trong dáng đẹp, kiểm tra đường bao rồi mới cân nhắc vẽ thêm dáng. Giữ đầu, thân và mặt thành hình liền mạch. Tránh kéo chân tay để ép khớp tới đích.

## Dựng một lượt gọi và đáp

Ví dụ thử cho phương án “Chơi nhạc” trong [phần viết truyện](storytelling.md). Giả định phách đều 120 BPM, tiếng giọt ở giây 2 và tiếng vỗ đáp ở giây 2,5. Đây là mốc dàn thử, cần đổi theo bản thu thật. Với nhịp biến thiên, lấy khoảng cách giữa các phách gần điểm nhấn. Nếu từ rơi lệch phách, ưu tiên ý câu và tiếng hát đã nghe.

| Giây | Trọng tâm | Dàn dựng |
|---|---|---|
| 1,00–1,50 | Thỏ nghe | Giữ dáng lắng nghe. Đặt sẵn bạn cáo ở mép phải trong khung rộng |
| 1,50–2,00 | Giọt rơi | Mắt thỏ nhìn theo giọt trước khi đầu nghiêng. Cáo lặng yên |
| 2,00–2,50 | Thỏ đáp | Giọt chạm lá. Thỏ chuẩn bị hai tay. Giữ máy để thấy đường đi của tay |
| 2,50–3,00 | Hệ quả | Hai tay chạm đúng tiếng vỗ rồi tách ra. Thỏ nhìn cáo |
| 3,00–4,00 | Cáo tiếp lời | Máy theo hướng nhìn sang phải. Cáo vỗ đáp khi thỏ đã dừng |

Ở lần lặp sau, thử để cáo chủ động và thỏ chờ đúng nhịp. Chỉ thêm cả nhóm khi từng vai đã được giới thiệu. Kiểm tra bằng cách che lời và hỏi xem còn phân biệt được ai làm mẫu, ai học theo và khi nào họ cùng thành công.

## Từ ý đồ đến khóa chuyển động

- Đặt `line` và `id` trong [story.events](../kids-story.md). Nếu từ 3 thực sự là lúc chạm, dùng `"contact":{"word":3}`. Nếu chỉ đổi trạng thái, dùng `changeAt` cùng `set`. Đạo cụ phải đọc trạng thái trong callback để biến đổi trên hình. Xem đúng khung chạm vì một nhãn sự kiện chưa đảm bảo dáng tay của mọi loài khớp tiếng.
- Chọn `enter` và `exit` cho khoảng có mặt, `start` và `end` cho lúc diễn. Trong `performances`, thời gian đường đi tính từ đầu bài, còn `pose.keys[].at` tính từ lúc vào. Nếu vào giây 1 và cần đổi dáng ở 2,5 thì đặt `at` bằng 1,5. Cập nhật cả đường máy và đường đi khi căn lại lời.
- Tạo đoạn nhìn chung trước khi chuyển vai. Thử cỡ cao 20–35% khung lúc chuyển giao và 35–50% khi diễn động tác. Các mức này là gợi ý của kit. Đặt vị trí, tỉ lệ và [máy quay](../kids-world.md) thật, đo lại trong ảnh. Tránh lia mạnh cùng lúc đổi mặt và chạm vật. Giữ hướng chuyển động qua ranh giới câu.
- Theo [hướng dẫn về chuyển động mắt](https://www.animationmentor.com/blog/tutorial-animate-blinks-eye-movement/), thử cho mắt đến đích trước đầu và thay đổi chớp mắt theo ý nghĩ. Với `cel`, dùng `aim` trỏ tới cùng đường đi của vật nếu có. Khi vai đảo hướng, kiểm tra cả hai phía. Tránh để cả nhóm chớp cùng lúc hoặc nhắm mắt suốt khoảnh khắc nhận ra bạn.
- Chỉ diễn khẩu hình khi xác nhận nhân vật đang trực tiếp nói hoặc phát âm tại miệng. Kiểm [mốc miệng](../kids-lyrics.md) cho cả thoại và tiếng kêu riêng. Ca sĩ hát lời kể hoặc hát mô phỏng tiếng kêu thì nhân vật giữ nét nghỉ, vẫn có thể phản ứng bằng tai, mắt, đuôi và thân.

## Kiểm hình trước khi duyệt

Trong thư mục bài đã có timeline, chạy `node ../../kid_mv/kit/render.mjs faces mat` và `node ../../kid_mv/kit/kids_qa.mjs --strict`. So góc chính diện, ba phần tư và nghiêng ở miệng nghỉ và mở. Kiểm mắt xa nằm trong viền mặt, trục mũi và miệng cùng xoay với đầu, đồng tử chỉ đúng đích. Sau đó xem lại bằng máy của cảnh thực ở trước, ngay và sau mỗi điểm chạm hoặc chuyển vai. Một kiểm tra tự động đạt vẫn có thể bỏ sót biểu cảm lệch.

Giữ nét mặt và dáng đọc được trên màn hình nhỏ. Chọn [phát lại 60 fps](../kids-playback.md) cho chuyển động liên tục của thân, vật và máy. Dáng vẽ có thể giữ nhiều khung. Kiểm tra tốc độ thật và từng khung để phân biệt chủ ý giữ dáng với nhảy vị trí. Dùng tên kênh duy nhất ở watermark.
