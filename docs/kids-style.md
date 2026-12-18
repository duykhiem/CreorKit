# Định hướng hình ảnh cho MV thiếu nhi trong CreorKit

Đây là tài liệu nghiên cứu cho [chế độ kids_mv](kids-mv.md). Hai mẫu cùng dùng khung ngang, hình khối phẳng và nét vẽ minh họa. CreorKit dùng Three.js với camera trực giao, nhân vật có khớp và bối cảnh chia lớp. Các khung hình không cho biết phần mềm hay kỹ thuật mà tác giả gốc đã dùng.

**Đề xuất đầu tiên** là dùng màu và độ rõ của hành động kiểu truyện tranh cho các khổ hát lặp. Dành các đoạn dạo và khoảng nghỉ cho diễn xuất bằng ánh mắt, tay và phản ứng với đồ vật. Thiết kế nhân vật, bố cục, đạo cụ, bảng chữ và đường chuyển động mới cho từng bài. Các mẫu chỉ dùng để phân tích.

## Hai cách đạo diễn

### [Nông trại vui vẻ – Chun Chin](https://www.youtube.com/watch?v=gLB6mXX28V0)

| Mốc gần đúng trong tệp | Quan sát | Nguyên tắc có thể dùng lại |
|---|---|---|
| 00:14–00:21 | Từ toàn cảnh chuồng trại sang bờ ao. Vịt đi ngang, cánh đổi tư thế. Cây và đá ở mép khung. | Cho trẻ thấy nơi chốn trước. Chừa khoảng trống về phía nhân vật sắp đi. |
| 00:30 | Vịt ở dưới nước. Chữ tượng thanh cạnh đầu, lời hát ở dưới. | Tách chữ nhấn khỏi dòng lời. Đặt chữ theo điểm neo cạnh nhân vật, tránh mắt và miệng. |
| 01:00–01:01 | Heo đổi dáng, nghiêng đầu và há miệng. Hàng rào phía sau gần như đứng yên. | Tập trung thay đổi vào hình dáng chính. Cho biểu cảm cực đại rơi vào âm tiết nhấn. |
| 01:20 và 01:40 | Chuột có khoảng giữ dáng. Gà nâng đầu, chữ ngắn xuất hiện bên cạnh. | Xen kẽ động tác lớn với khoảng giữ dáng. Mỗi loài có một bộ phận diễn chính. |

Nền có mảng màu loang, hạt và nét cọ. Nhân vật tách khỏi nền nhờ đường viền nâu mảnh và mắt có điểm sáng. Thử vân giấy cố định theo tọa độ từng mảng. Nếu đổi hạt ngẫu nhiên mỗi khung, bề mặt sẽ trông như đang rung.

### [Mẫu Tí Đù – TIDU Studio](https://www.youtube.com/watch?v=V3h2_GN5SMA)

| Mốc gần đúng trong tệp | Quan sát | Nguyên tắc có thể dùng lại |
|---|---|---|
| 00:02–00:20 | Cây và mái nhà giữ vị trí, trời đổi từ xanh sáng sang tối. | Tạo biến cố bằng bầu trời, ánh sáng hoặc lá bay khi camera đứng yên. |
| 00:45–00:46 | Cận bàn tay mở dần dưới mưa, nền xanh đậm. | Dành một cảnh riêng cho chi tiết gây ra phản ứng tiếp theo. Vẽ đủ tư thế ngón tay để động tác đọc được. |
| 01:20–01:21 | Miệng mở rộng, thu tròn, rồi khép trong khi mắt và tay vẫn đọc rõ. | Điều khiển mắt, miệng và xoay đầu riêng. Có thể giữ thân qua vài âm tiết. |
| 01:40–01:41 | Đồng tử đổi hướng trong khung trung. | Cho mắt nhìn sang trước khi đầu xoay hoặc trước khi cắt sang đồ vật. |
| 02:40, 03:00, 03:55 | Cảnh hai người, góc nhìn lên xà nhà, rồi cảnh gia đình ở bàn ăn. | Dùng toàn cảnh để xác lập quan hệ, cận chi tiết để kể nguyên nhân, trở về trung cảnh cho phản ứng. |

Nét mực đậm hơn ở đường bao nhân vật, nét trong mặt và các vạch tường mảnh hơn. Nền có nhiều chi tiết nhỏ. Giữ vùng phía sau mắt và miệng đơn giản, nhất là khi nhân vật quay đầu. Mẫu này hữu ích cho diễn xuất và không khí. Cách đặt nhịp cho MV cần dựa trên bài hát mới.

## Đo màu và sắc độ

Đã đọc hai MP4 cục bộ bằng OpenCV 4.12.0, cùng kích thước 1280 × 720 và tốc độ danh định 30 fps. Lấy một khung mỗi 2 giây từ giây 10, gồm cả mốc cuối trong bảng. Trong từng khung lấy điểm từ tọa độ (4, 4) với bước 8 px theo hai chiều, được 14.400 điểm. Gộp các điểm cùng trọng số. Y′ là mức xám theo `COLOR_BGR2GRAY`, S là độ bão hòa theo `COLOR_BGR2HSV`, cùng thang 0–255. P05 và P95 là phân vị 5% và 95%.

| Mẫu và khoảng lấy mẫu | Khung | Y′ P05 / trung vị / P95 | S trung vị | Tỷ lệ Y′ dưới 48 |
|---|---:|---:|---:|---:|
| Chun Chin 10–148 s | 70 | 66 / 172 / 242 | 148 | 1,93% |
| Tí Đù 10–262 s | 127 | 10 / 156 / 224 | 99 | 10,37% |
| Tí Đù 10–58 s | 25 | 37 / 101 / 224 | 111 | 20,19% |
| Tí Đù 60–262 s | 102 | 0 / 165 / 226 | 91 | 7,96% |

Trong các mẫu này, cảnh nông trại có nhiều màu bão hòa và ít vùng tối. Đoạn đầu có mưa của Tí Đù có trung vị Y′ thấp hơn 64 mức so với đoạn sau. Đoạn sau vẫn gồm cảnh tối và chữ cuối phim trên nền đen, ví dụ ở 04:20. Không dùng tỷ lệ tối của toàn tệp làm mục tiêu cho một cảnh trong nhà.

Để tìm màu đại diện, lấy mỗi điểm thứ năm trong chuỗi điểm đã gộp, chuyển sang Lab 8 bit của OpenCV và phân thành 16 cụm bằng k-means. Dùng seed 42, khởi tạo k-means++, 2 lần thử, tối đa 35 vòng, epsilon 0,25. Làm tròn tâm cụm, đổi về RGB. Một số cụm chính theo phần trăm điểm phân loại được ghi dưới đây.

| Khoảng | Tâm cụm và tỷ trọng ước tính |
|---|---|
| Chun Chin 10–148 s | `#906234` 11,1% · `#E6C35F` 10,4% · `#693E25` 9,4% · `#AAEDE7` 8,5% · `#A5C04E` 6,8% |
| Tí Đù 10–58 s | `#103D44` 15,8% · `#784948` 14,3% · `#F1D9B7` 11,8% · `#132E30` 10,3% |
| Tí Đù 60–262 s | `#EADFAD` 17,8% · `#F8D8CA` 10,7% · `#E6BD94` 9,3% · `#CC6249` 8,1% |

Các cụm chịu ảnh hưởng của diện tích nền, thời lượng cảnh, chữ, chuyển cảnh và nén video. Chúng chỉ ước lượng màu nhìn thấy trong tệp. Không suy ra màu vật liệu gốc hoặc màu da chuẩn từ tâm cụm.

## Hai bảng màu đề xuất cho thiết kế mới

Các mã sau là lựa chọn mỹ thuật sRGB để thử nghiệm. Ở 1920 × 1080, kiểm tra nét theo pixel của hình xuất và kiểm lại ở 480 × 270. Giảm nét trong trước nếu mặt nhân vật bị rối khi thu nhỏ.

### Đồng cỏ và hồ nước

| Vai trò | Màu gợi ý |
|---|---|
| Trời và mặt nước | `#BCE6E2` · `#82DCD8` |
| Cỏ và đất nắng | `#A6C760` · `#F2C767` |
| Điểm nhấn ấm và vùng sáng | `#C75D40` · `#FFF1CB` |
| Viền nhân vật | `#653C32` |

Thử nét bao 2–3 px, nét trong 1,5–2 px, vân giấy trộn 3–6% trên nền. Ở cảnh đơn, để nhân vật cao khoảng 45–60% khung. Chọn nền mát cho nhân vật ấm và ngược lại.

### Ngôi nhà sau mưa

| Vai trò | Màu gợi ý |
|---|---|
| Trời sáng và lá | `#83E0EE` · `#B5D96A` |
| Tường và mái | `#F4E4BE` · `#D46A4D` |
| Áo và một sắc da gợi ý | `#49A59A` · `#F9CBBB` |
| Nét mực và nền mưa | `#352E3E` · `#183A4B` |

Thử nét bao 2,5–4 px, nét mặt 1,5–2 px. Tách nền thành 3 lớp xa, giữa và gần. Khi trời tối, đổi bảng màu nền và giảm tương phản chi tiết xa, giữ mắt, tay và đạo cụ chính dễ đọc. Với cận biểu cảm, thử cho mặt chiếm 50–70% chiều cao khung.

## Đo nét và chuyển động

Mỗi mốc trong bảng mở một cửa sổ dài một giây gồm 31 khung, tính cả hai đầu. Cột nét tối lấy riêng khung đầu ở 720p, đo tỷ lệ điểm có kết quả phép hình thái học black-hat trên ảnh xám lớn hơn 64 với phần tử chữ nhật 5 × 5. Chỉ số này nhạy với vạch tối nhỏ, cả vân nền và chữ. Nó không đo trực tiếp độ dày đường viền.

Để đo thay đổi, thu ảnh xám về 320 × 180 bằng `INTER_AREA`. Với mỗi cặp khung liền nhau, tính phần trăm điểm có chênh lệch tuyệt đối lớn hơn 12 mức. Cột gần tĩnh đếm số cặp có dưới 0,5% điểm thay đổi trong 30 cặp. Cột cuối so sánh các khung 0, 5, 10, 15, 20, 25, 30 theo từng cặp kế tiếp và lấy trung vị của sáu tỷ lệ.

| Cảnh | Nét tối | Cặp gần tĩnh | Thay đổi sau 5 khung |
|---|---:|---:|---:|
| Chun Chin 00:20 | 0,43% | 0/30 | 13,11% |
| Chun Chin 00:30 | 0,45% | 0/30 | 8,97% |
| Chun Chin 01:00 | 0,44% | 13/30 | 3,14% |
| Chun Chin 01:20 | 0,86% | 30/30 | 0,07% |
| Chun Chin 01:40 | 0,61% | 22/30 | 1,12% |
| Tí Đù 00:14 | 1,83% | 14/30 | 2,88% |
| Tí Đù 00:45 | 0,36% | 18/30 | 9,48% |
| Tí Đù 01:20 | 2,09% | 18/30 | 7,29% |
| Tí Đù 01:40 | 2,52% | 25/30 | 2,38% |
| Tí Đù 03:55 | 4,21% | 0/30 | 14,59% |

Ở 01:20 của Tí Đù, nhiều cặp khung gần tĩnh vẫn đi cùng một biểu cảm rõ. Ở 01:20 của Chun Chin, chuyển động rất nhỏ trong cả giây. Các số đo gồm chuyển động máy, chữ, hiệu ứng và nhiễu nén. Không thể suy ra tốc độ vẽ gốc, tốc độ khớp hay BPM. Chưa đối chiếu âm thanh với các khung.

## Cách thử trong Three.js

1. Dựng bằng camera trực giao. Dùng đường cong và mảng tô màu riêng cho đầu, thân, cánh hoặc tay chân. Đặt trục quay tại khớp. Chuẩn bị hình chính diện và góc ba phần tư để đổi khi quay đầu. Giữ bàn chân đang chịu lực tại mặt đất.
2. Xuất 30 fps. Thử cập nhật dáng ở 12 lần/giây với thời điểm lấy mẫu `floor(t * 12) / 12` cho các cử chỉ có khoảng giữ. Để camera chạy liên tục và cho phép động tác nhanh dùng đủ 30 fps. Khi cần khớp từ hát, ưu tiên mốc âm tiết, tránh làm tròn hai lần.
3. Tách hướng nhìn, chớp mắt và bộ miệng khép, mở rộng, mở vừa, tròn, cười. Thử cho mắt đi trước đầu 2–4 khung. Chuẩn bị động tác trước phách nhấn khoảng 1/4 phách, đạt tư thế rõ nhất trên phách, giữ 1/4–1/2 phách rồi thả. Đây là thông số thử, cần điều chỉnh theo câu hát.
4. Dùng một hành động chính mỗi câu. Ví dụ với bài mới về hạt nảy mầm, cho nhân vật nhìn xuống, cắt cận mầm tách đất rồi trở lại gương mặt ngạc nhiên. Ở lần lặp sau thay độ lớn và hướng nghiêng của mầm. Giữ hình dáng và tỉ lệ nhân vật xuyên suốt.
5. Duyệt một toàn cảnh, một cận biểu cảm và một tư thế hành động. Khi làm video thực tế, kiểm tra thêm một đoạn có nhạc ở tốc độ thường. Tắt chữ để kiểm tra hành động có tự kể được câu hát, xem thu nhỏ để bắt nét rung và kiểm tra chân trượt, mắt lạc hướng, chữ che mặt, điểm nhấn đến sớm hoặc muộn.
