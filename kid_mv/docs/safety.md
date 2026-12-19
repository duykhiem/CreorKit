# An toàn trẻ em trong kid_mv

Dùng cho Claude, Codex và người biên tập từ lúc chọn truyện đến khi duyệt hình. Đây là quy tắc biên tập của CreorKit. Bộ kiểm tra đọc dữ liệu do người dựng cung cấp, không tự hiểu hình hoặc xác minh khả năng giám sát ngoài đời.

## Xem như một em bé đang xem không tiếng

1. Nếu bé bắt chước ngay, bé sẽ làm gì? Một con vật biết nói, dù ở xứ sở tưởng tượng, có thể là hình mẫu của trẻ.
2. Ai đang chăm sóc bé? Đừng coi bạn nhỏ, nhân vật ngoài khung hoặc tên mẹ trong danh sách vai là bằng chứng có người trông. Kiểm tra khả năng tiếp cận nước, giao thông, độ cao, điện, lửa, thuốc, đồ nhỏ và người lạ.
3. Hệ quả nhìn thấy là gì? Không thưởng cho hành động nguy hiểm bằng lời khen, quà, hiệu ứng ăn mừng hoặc đoàn tụ. Chọn hành động an toàn dẫn đến kết quả đó.
4. Kiểm tra cả phần dạo, lúc chuyển vai, cảnh cận và kết bài. Nếu máy lia làm mất người trông trong cảnh có nguy cơ, dàn lại để thấy rõ. Chỉ gửi hình duyệt khi đã giải quyết các điểm chưa rõ.

Ví dụ bé nhớ mẹ. Loại ý tưởng bé tự rời nhà, ngủ gật trên thuyền và nhảy qua nước để được ôm. Có thể cho bé chờ cùng bà trong góc chơi, xoay hộp rối hình trăng để đoán từng đặc điểm của mẹ. Trình bày rõ kích thước món đồ chơi, bàn tay của bà và không gian trong phòng. Mẹ bước vào ôm bé.

Tham khảo [CDC về giám sát và áo phao](https://www.cdc.gov/drowning/prevention/index.html) và [AAP về khả năng ở nhà một mình](https://www.healthychildren.org/English/safety-prevention/at-home/Pages/is-your-child-ready-to-stay-home-alone.aspx).

## Hợp đồng dữ liệu

Dự án Director nhập mới bật `"safetyReview": true` trong song.json. Bản cũ có thể bật cờ này và biên tập direction.json tại chỗ. Khi dự án đã có `direction.safety`, quy trình kiểm tra cũng hoạt động. Không đổi cờ để né cảnh báo. Giữ bản cũ và chuyển sang phiên bản mới trên bản sao khi cần.

- Với **cả ba** ý tưởng, thêm `"safety": {"decision":"pass","reason":"Bé ở cùng bà và dùng đồ chơi trên thảm"}` hoặc `"reject"` với lý do cụ thể ngay trong từng phần tử `pitches`. Loại phương án nguy hiểm trước khi so điểm. Nếu cả ba bị loại, viết lại.
- Ở gốc direction.json khai báo `safety.ages` theo ID vai, gồm `preschool`, `child`, `adult` hoặc `unknown`. Dùng tuổi tương thích với `cast[id].ageBand`. Khi có nguy cơ phải biết tuổi của từng vai.
- Khai báo `spans` theo giây tuyệt đối, từ 0 đến cuối bài, liên tục theo thứ tự. Mốc cuối không nằm trong khoảng. Chia khi đổi bối cảnh, nguy cơ hoặc người chăm sóc. Mỗi khoảng phải liệt kê đúng các vai thấy được, cả vai phụ và phản ứng qua chuyển cảnh. Đăng ký hình tự vẽ vào `stage.cast` với đối tượng chứa lớp hình thật.
- Viết `action` và `outcome` có thể xem khi tắt tiếng. Dùng `hazards: []` khi thực sự không có nguy cơ. Một số từ như “thuyền” cần giải thích `context` nếu chỉ là mô hình hoặc đồ chơi. Từ khóa là gợi ý rà soát. Chính người dựng phải nhận diện nguy cơ còn lại.

Ví dụ cho bài 6 giây, trong đó bé chơi cùng bà.

```json
{
  "safety": {
    "ages": {"kit":"preschool","grandma":"adult"},
    "spans": [{
      "start":0, "end":6, "actors":["kit","grandma"], "hazards":[],
      "action":"Bé lật sách cùng bà", "outcome":"Bé chỉ đúng chiếc nơ trong tranh"
    }]
  }
}
```

## Khi còn nguy cơ

Các mã hợp lệ gồm `water`, `boat`, `road`, `height`, `fire`, `electricity`, `medicine`, `choking`, `stranger`, `separation`, `other`, `jump_over_water`, `leaving_alone`. Hai mã cuối bị loại nếu nhân vật là trẻ. Mọi cảnh bơi phải ghi `water`. Mọi nguy cơ phải ghi rõ `mitigation` và xác nhận `rewardsRisk: false` sau khi kiểm tra. Với trẻ, chỉ định `caregiver` là ID một người lớn trong cùng khoảng và xác nhận `attentive: true`. Trên thuyền, `lifeJackets` phải liệt kê từng trẻ mặc áo phao. Xác minh bằng hình.

Mọi khoảng có nguy cơ cần `stage.safetyAt(t)` trong scene.js. Trả về dữ liệu từ cùng trạng thái đang dùng để vẽ sau khi cập nhật khung. Ví dụ dưới minh họa một hàm phụ, cần thay `readDrawnState` bằng hàm thật của cảnh.

```js
stage.safetyAt = t => {
  const s = readDrawnState(t)
  return {
    hazards: s.hazards,
    zones: {kit: s.kit.zone, grandma: s.grandma.zone},
    supervising: s.grandma.watchingKit ? {kit: 'grandma'} : {},
    lifeJackets: s.kit.wearingLifeJacket ? ['kit'] : []
  }
}
```

Không sao chép khai báo dự kiến thành dữ liệu kiểm chứng. Khi có nguy cơ, QA kiểm từng khung, đối chiếu vai đang hiện, vùng, trạng thái giám sát, khoảng cách trên màn hình và áo phao theo khai báo thực tế. Kiểm tra khoảng cách chỉ là dấu hiệu cần xem lại. Nếu có nhiều trẻ, trả về từng cặp trong `supervising`. Khi không có nguy cơ, công cụ lấy mẫu thêm ít nhất hai lần mỗi giây ở tốc độ phát thông thường, cùng các mốc chuyển cảnh. Hình không thuộc rig của vai, đồ họa che khuất và trạng thái khai sai vẫn có thể lọt kiểm tra. Luôn duyệt bằng mắt.

## Kiểm tra trước khi dựng

Trong thư mục `videos/<slug>`, chạy `python ../../kid_mv/kit/music_timeline.py`, đọc storyboard.md và director-review.json. Bản nháp được phép ghi để biên tập, còn bản `draft: false` có lỗi an toàn phải sửa trước khi tạo lại timeline. Không dùng timeline cũ sau lệnh lỗi. Chạy `node ../../kid_mv/kit/kids_qa.mjs --strict` và đọc trường `safety` trong kids-qa.json. `safety-untracked-actor` báo vai khai báo nhưng chưa thấy qua rig, `safety-missing-observation` báo thiếu dữ liệu lúc dựng. Xem ảnh trước, trong và sau hành động. Kiểm tra an toàn không thay cho việc người dùng duyệt ba ảnh.
