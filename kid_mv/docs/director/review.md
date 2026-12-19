# Tự kiểm kịch bản và dàn cảnh cho Claude/Codex

Trong thư mục bài đã bật `"director": true` ở `song.json` và có `direction.json`, chạy `python ../../kid_mv/kit/music_timeline.py`. Đọc `storyboard.md` cạnh `director-review.json`. Sửa ý đồ trong `direction.json` rồi biên dịch lại. Giữ nguyên bản nhạc, lời gốc, dấu, thứ tự câu lặp và mốc người dùng đã khóa. Các tệp xuất có thể bị ghi đè.

## Đọc kết quả

Đối chiếu [tỉ lệ đầu, thân và chân](acting.md#tỉ-lệ-đầu-thân-và-chân) trong storyboard với `proportions` của `kids-qa.json`. QA đo từ mốc đỉnh, cằm và hai bàn chân trong hệ tọa độ nhân vật ở các khung lấy mẫu. Lỗi `body-*` chặn dựng video khi mẫu đứng thiếu mốc, tỉ lệ lệch, chân trụ sai, hai chân đặt quá gần, quá xa hoặc chênh cao lúc nghỉ. Dáng tự nhiên và tài sản `auto` thiếu cấu trúc tương thích không có số đo. Xem trực tiếp dáng, đường viền, tiếp xúc với nền và hiện tượng trượt chân khi đi.

Đọc [quy trình an toàn](../safety.md) trước khi duyệt. Với `safetyReview`, so khớp `safety.actors` trong kids-qa.json với số vai thực tế ở từng đoạn, đặc biệt vai phụ và người chăm sóc. Xem ảnh thật ngay cả khi kiểm tra tự động đạt. Dùng `--strict` sau khi biên tập. Đối chiếu cả các âm thanh phải giữ im lặng trên các vai theo [quy tắc nguồn âm](../kids-lyrics.md).

Với nhóm `families`, `family-palette` báo thiếu màu chung, `family-color` báo màu riêng khác bảng chung, `family-profile` báo thiếu thông tin vai và `family-contrast` nhắc khi cả nhóm có cùng mô tả tạo hình hoặc tính cách. Đối chiếu với tuổi, diễn xuất và lời. Xem trực tiếp khung có các vai cạnh nhau để kiểm chứng màu và tỉ lệ, kể cả khi báo cáo trống.

[Hàm review(tl)](../../kit/director_review.py) nhận timeline đã biên dịch, trả danh sách nhận xét theo thời gian, mỗi mục có `code`, `severity`, `message`, thêm `at` tính bằng giây và `event` nếu có. Hàm chỉ đọc dữ liệu. Nó không nghe nhạc hay xem hình.

| Mức | Claude/Codex cần làm |
|---|---|
| `error` | Sửa trước khi dựng. Ví dụ hai đường diễn của cùng nhân vật chồng thời gian, đường không tồn tại hoặc mốc trùng nhau. Đường trước kết thúc đúng lúc đường sau bắt đầu là hợp lệ. |
| `warning` | Kiểm tra đúng giây được nêu. Sửa hoặc ghi lý do nghệ thuật cho lựa chọn đó. |
| `info` | Gợi ý cân nhắc. Có thể giữ điệp khúc lặp, động tác tại chỗ hay dáng diễn được chủ đích thay thế. |

Các ngưỡng dưới đây là quy ước nội bộ để chọn đoạn cần xem.

- `lyric-gap` xuất hiện nếu hơn nửa câu nằm ngoài các hành động chính. Hai vai đồng diễn chỉ tính thời lượng một lần. `bridge-gap` chỉ khoảng trống từ 4 giây trở lên trong cả lịch lời và hành động. Nghe lại để nhận ra dạo đầu, chuyển đoạn, ngân hoặc kết.
- `repetition` gợi ý xem lại từ bốn hành động liên tiếp cùng động tác, cỡ cảnh, sắc thái và kiểu chuyển trong ít nhất bốn giây. `missing-result` nhắc kiểm hệ quả khi từ ba sự kiện trở lên đều thiếu `result` và `set`. Viết ra hệ quả chưa đảm bảo khán giả thấy được.
- `early-change`, `same-state` nhắc xem lại thời điểm đổi trạng thái. `prop-absent`, `missing-relay`, `distant-contact` kiểm cửa sổ đạo cụ và ước lượng tầm với rộng theo tọa độ thế giới. Vẫn phải nhìn ảnh để chắc chắn bàn chân chạm đúng vật.
- `no-overlap` kiểm lịch hai vai ở câu liền kề có giao nhau ít nhất một khung khi dùng `relay`, `gaze` hoặc `handoff`. Một cú cắt có chủ đích được bỏ qua. `fast-pan` nhắc kiểm khi máy lia hơn 25% chiều rộng hoặc chiều cao khung hình giữa hai mốc, đồng thời tốc độ trung bình vượt 150% kích thước đó mỗi giây. Đây là độ dịch chuyển bố cục, độc lập với FPS mã hóa.

## Vòng đọc lại của đạo diễn

1. **Nghe nhạc và đọc lời.** Với từng câu, chỉ ra ai muốn gì, động từ nào cần thấy, phách nào tạo kết quả. Ở câu lặp, chọn chi tiết giữ nguyên để trẻ nhận ra và một thay đổi có ích cho câu chuyện. Nghe kiểm mốc gợi ý trước khi đổi.
2. **Tắt tiếng để đọc hình.** Thu nhỏ ảnh. Nếu không nhận ra vai chính, động tác hoặc vật được nhìn, bớt chi tiết tranh chú ý, đổi dáng hoặc tách đường bao. Kiểm tra mắt, miệng khi xoay đầu. Giữ khoảng trống theo hướng đi và ưu tiên thấy cả hai vai lúc trao lượt. Xem [nguyên tắc dàn cảnh của Animation Mentor](https://www.animationmentor.com/blog/tutorial-12-principles-of-animation/).
3. **Theo dấu qua điểm nối.** Đặt cạnh nhau ảnh trước, đúng và sau khi chuyển vai. Xác định mắt người xem đang ở đâu, hướng nhìn của nhân vật, chiều chuyển động và vị trí vật được trao. Ví dụ mèo chạm chuông, chuông rung ở bên phải, ong nhìn về trái rồi đáp lại. Nếu chuông đã rung trước lúc chạm hoặc biến mất giữa đường, sửa thời điểm và đường đi. Xem [hướng nhìn, trục hành động và điểm dẫn mắt của Adobe](https://www.adobe.com/creativecloud/video/hub/ideas/what-is-continuity-editing-in-film.html).
4. **Xem cả đoạn có tiếng.** Kiểm tra nhịp chuẩn bị, chạm, phản ứng, khoảng nghỉ và nét riêng của mỗi vai. Đối chiếu mở đầu với kết bài. Có thể dùng tương phản động tác lớn và khoảng lặng theo [hướng dẫn diễn xuất của Animation Mentor](https://www.animationmentor.com/blog/10-advanced-acting-performance-tips-for-animators/).
5. **Chỉnh và kiểm lại.** Ghi mốc, lỗi nhìn thấy, thay đổi cụ thể và điều cần thấy sau sửa. Biên dịch lại, so cùng mốc và hai cảnh kề. Chỉ báo đã nghe, đã xem hoặc đã kiểm khi thực hiện được. Trước khi dựng toàn bài, gửi ba ảnh mở đầu, cận biểu cảm và hành động để người dùng duyệt.

Kiểm tra [sân khấu thực](../kids-world.md) bằng các lệnh sau trong thư mục bài. Ví dụ điểm nối ở giây 2 với 60 FPS. Thay mốc bằng thời gian của bài đang làm.

```sh
node ../../kid_mv/kit/kids_qa.mjs
node ../../kid_mv/kit/kids_qa.mjs inspect 1.983333 2 2.016667
node ../../kid_mv/kit/render.mjs still 1.983333 truoc.png
node ../../kid_mv/kit/render.mjs still 2 noi.png
node ../../kid_mv/kit/render.mjs still 2.016667 sau.png
```

Kiểm thử phần đọc dữ liệu bằng `python -B -m unittest kit.test.test_director_review kit.test.test_director_safety` trong thư mục `kid_mv/`.
