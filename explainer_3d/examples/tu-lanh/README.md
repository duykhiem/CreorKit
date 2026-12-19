# Ví dụ 1: Tủ lạnh, "Mở toang tủ lạnh, phòng có mát hơn?"

Bản thử của `../../PROMPT.md` (chỉ chữ, chưa đọc lời, chưa dựng hình). Có thêm `scene.js`: tủ lạnh dựng chi tiết bằng `kit/web/parts.js` (`PROMPT.md` D.6). `python3 explainer_3d/tools/new_video.py thu --from examples/tu-lanh/script.json --channel "Tên Kênh"` chép cả hai file vào `videos/thu/`. Mốc giây là **ước lượng** ở tốc độ 4,5 tiếng/giây, tính bằng `explainer_3d/tools/estimate.py`; độ dài thật chỉ có sau khi đọc lời. Kịch bản máy đọc được: `script.json` trong thư mục này.

## 0. Phiếu điền

```
CHỦ ĐỀ:            tủ lạnh
LOẠI:              đồ vật
CÂU HỎI LÕI:       Mở toang cửa tủ lạnh thì căn phòng mát hơn hay nóng hơn, và vì sao?
NGỘ NHẬN PHỔ BIẾN: tủ lạnh "tạo ra" hơi lạnh; mở tủ lạnh làm mát phòng
SỰ THẬT ĐÃ BIẾT:   (để AI tự tìm)
ĐỘ DÀI:            90
BỐI CẢNH:          bếp (căn bếp có sẵn trong `kit/scene_template.js`)
TÊN KÊNH:          (để trống: AI hỏi trước khi làm)
GÓC ĐÃ LÀM RỒI:    không rõ
```

## 1. FACTS.md

Ngày kiểm: 13/12/2026.

| # | Câu (id) | Giá trị trong video | Giá trị gốc | Nguồn | Ý chính của nguồn | Ghi chú |
|---|---|---|---|---|---|---|
| F1 | L04, L05, L18 | tủ lạnh "khuân" nhiệt, không tạo lạnh | – | [Penn State EGEE 102, 6.4 Refrigerators](https://courses.ems.psu.edu/egee102/node/2402) | Tủ lạnh là "heat mover": lấy nhiệt từ trong tủ, đẩy ra căn bếp ấm hơn | |
| F2 | L06, L07, L12, L13, L15 | chu trình: bay hơi hút nhiệt → máy nén làm nóng hơn phòng → nhả nhiệt → qua chỗ thắt hẹp tụt áp, lạnh lại | – | Penn State EGEE 102 (như trên); [UMD Phys104, slide "Air conditioners"](https://physics.umd.edu/studinfo/courses/Phys104/einstein/Spr03/Bloomfield-pdf/6.3-air_conditioners.pdf) | Máy nén ép môi chất, tăng áp suất và nhiệt độ; vì nó nóng hơn không khí bếp nên nhiệt chảy ra; qua van tiết lưu hoặc ống mao thì tụt áp và lạnh đi | "Ống mao" = capillary tube |
| F3 | L07 | mồ hôi bay hơi làm mát da | – | [HyperPhysics, Perspiration Cooling of Body](https://hyperphysics.gsu.edu/hbase/thermo/sweat.html) | Bay hơi lấy nhiệt từ da | Phép so sánh, cùng nguyên lý bay hơi hút nhiệt |
| F4 | L14 | nhiều tủ có dàn nhả nhiệt trong thành bên, hông ấm là bình thường | – | [IKEA, "Why is the side of my fridge/freezer warmer…"](https://www.ikea.com/se/en/customer-service/knowledge/articles/d44g511g-78cc-4d61-bc36-1e7894d444e7.html) | Ở nhiều model mới, dàn ngưng nằm trong thành bên thay vì phía sau, nên mặt ngoài ấm | Nguồn của một hãng; nói "nhiều tủ", không nói "mọi tủ" |
| F5 | L17, L18 | điện máy nén cũng thành nhiệt; nhiệt đổ ra > nhiệt lấy vào | – | [Đại học Illinois, Q&A Vật lý "Open Refrigerator"](https://van.physics.illinois.edu/ask/listing/1790) | Vì không hiệu quả tuyệt đối, một phần điện thành nhiệt, nên nhiệt đổ ra ngoài tủ nhiều hơn nhiệt bơm ra | |
| F6 | L01, L19 | mở tủ: có chỗ mát hơn, nhưng nhiệt độ trung bình của phòng tăng | – | Đại học Illinois (như trên) | Câu trả lời là "không"; nhiệt độ trung bình phòng tăng, dù có chỗ nóng chỗ lạnh | |
| F7 | L08, L09 | ngăn mát ≤ 4 °C | 40 °F | [FDA, Refrigerator Thermometers](https://www.fda.gov/food/buy-store-serve-safe-food/refrigerator-thermometers-cold-facts-about-food-safety) | Giữ tủ ở 40 °F hoặc thấp hơn | 40 °F = 4,4 °C, làm tròn xuống 4 °C |
| F8 | L09 | vi khuẩn gây ngộ độc có thể tăng gấp đôi sau mỗi 20 phút ở nhiệt độ phòng | – | FDA (như trên) | Số vi khuẩn gây bệnh từ thực phẩm có thể tăng gấp đôi mỗi 20 phút | Giữ chữ "có thể" như nguồn |

Phần minh hoạ: vị trí dàn lạnh, máy nén, ống mao và đường ống trong tủ; tủ không nhãn hiệu.

## 2. Ba góc kể, đã chọn góc A

| | Kiểu móc câu | Tiêu đề | Vì sao người xem tò mò |
|---|---|---|---|
| **A (chọn)** | Câu đố đặt cược + câu đố treo | Mở toang tủ lạnh, phòng có **mát hơn**? | Ai cũng từng nghĩ tới; đáp án ngược trực giác; cho người xem "đặt cược" ngay giây đầu |
| B | Phá ngộ nhận | Tủ lạnh **không hề** tạo ra lạnh | Mạnh nhưng trừu tượng, người xem chưa thấy liên quan tới mình |
| C | Bên trong có gì | Vì sao **hông tủ lạnh** nóng ran? | Cụ thể, nhưng "nóng ran" không có số đo để chứng minh |

Chọn A vì câu đố treo kéo người xem tới tận giây 80, và hai ý B, C vẫn dùng được làm bất ngờ ở giữa video (L04, L14).

## 3. Kịch bản

| id | giây | nhịp | thiết bị giữ chân | lời đọc | tiếng |
|---|---|---|---|---|---|
| L01 | 0,4–2,6 | moc-cau | moc-cau, cau-do-treo | Mở toang tủ lạnh, phòng mát hơn hay nóng hơn? | 10 |
| L02 | 3,1–4,8 | dat-cuoc | – | Đoán trước đi, cuối video có đáp án. | 8 |
| L03 | 5,7–7,5 | kham-pha | doi-hinh-lon | Cùng xem bên trong chiếc tủ nhé. | 7 |
| L04 | 8,3–11,0 | co-che-1 | lat-ngo-nhan | Bất ngờ đầu tiên: tủ lạnh không hề tạo ra hơi lạnh. | 12 |
| L05 | 11,4–14,3 | co-che-1 | nhan-hoa | Nó chỉ khuân hơi nóng trong ruột tủ, rồi đem đổ ra ngoài. | 13 |
| L06 | 15,2–18,1 | co-che-1 | the-muc | Khuân bằng một chất chạy vòng trong ống, gọi là môi chất lạnh. | 13 |
| L07 | 18,5–23,6 | co-che-1 | so-sanh-doi-thuong | Bên trong tủ, nó bay hơi ở dàn lạnh và hút nhiệt, y như mồ hôi bay hơi làm da bạn mát đi. | 23 |
| L08 | 24,5–26,5 | co-che-1 | doan-so | Thử đoán xem: ngăn mát nên lạnh cỡ nào? | 9 |
| L09 | 27,9–33,3 | co-che-1 | hau-qua | Bốn độ trở xuống. Vì ở nhiệt độ phòng, vi khuẩn gây ngộ độc có thể tăng gấp đôi sau mỗi hai mươi phút. | 24 |
| L10 | 34,1–37,2 | cau-do | – | Giờ môi chất đang ôm đầy nhiệt, mà ngoài phòng lại nóng hơn nó. | 14 |
| L11 | 37,7–40,6 | cau-do | cau-do-abc, dem-nguoc | Muốn nó nhả nhiệt ra phòng, máy phải làm gì? Bạn chọn đi. | 13 |
| L12 | 44,4–48,6 | giai-do | lat-vai-tro | Đáp án là B. Máy nén bóp chặt môi chất, làm nó nóng hơn cả không khí trong phòng. | 19 |
| L13 | 49,5–53,5 | co-che-2 | the-muc | Nhiệt tự chảy từ chỗ nóng sang chỗ lạnh, nên giờ nó mới chịu nhả nhiệt ra ngoài. | 18 |
| L14 | 53,9–58,2 | co-che-2 | bat-ngo | Nhiều tủ giấu dàn nhả nhiệt ngay trong thành bên, nên sờ hông tủ thấy ấm là bình thường. | 19 |
| L15 | 59,0–63,2 | co-che-2 | the-muc | Nhả xong, nó qua một chỗ thắt hẹp, tụt áp, lạnh buốt trở lại, rồi quay vào trong tủ. | 19 |
| L16 | 64,1–69,0 | cu-lat | dong-bang, cau-do-treo | Khoan đã. Tủ chỉ khuân nhiệt từ chỗ này sang chỗ kia, vậy mở cửa ra thì phòng phải giữ nguyên chứ? | 22 |
| L17 | 70,0–73,6 | cu-lat | hau-qua | Chưa đâu. Phần điện máy nén ăn vào cũng biến thành nhiệt, đổ thêm ra phòng. | 16 |
| L18 | 74,4–79,1 | vi-vay | – | Vì vậy, tủ lạnh là một cái bơm nhiệt, và nhiệt nó đổ ra luôn nhiều hơn nhiệt nó lấy vào. | 21 |
| L19 | 80,9–85,2 | tra-loi-loi | lat-ngo-nhan | Mở toang cửa, hơi lạnh có tràn ra thật. Nhưng tính trung bình cả phòng, nhiệt độ lại tăng. | 19 |
| L20 | 86,6–90,6 | ket-noi-vong | ket-noi-vong | Nên muốn mát phòng thì bật quạt, còn tủ lạnh thì cứ đóng cửa cho nó khuân nhiệt. | 18 |

Tổng ước lượng: 95,1 s (gồm 4,5 s dải nguồn).

## 4. Bảng nhịp (mốc ước lượng)

| Nhịp | Giây | Câu | Móc lại |
|---|---|---|---|
| Móc câu | 0,4–2,6 | L01 | câu đố đặt cược, treo tới L19 |
| Đặt cược + lời hứa | 3,1–4,8 | L02 | "cuối video có đáp án" |
| Khám phá bên trong | 5,7 | L03 | đổi hình lớn |
| Phần 1: bay hơi | 8,3–33,3 | L04–L09 | 8,3 lật ngộ nhận · 11,4 nhân hoá "khuân" · 18,5 so sánh mồ hôi · 24,5 đoán con số · 27,9 hậu quả vi khuẩn |
| Câu đố | 34,1–44,4 | L10–L11 | 37,7 câu đố A/B/C + đếm ngược 3 s |
| Giải đố + phần 2 | 44,4–63,2 | L12–L15 | 44,4 lật vai trò (làm nóng để nhả nhiệt) · 53,9 bất ngờ "hông tủ ấm" |
| Cú lật | 64,1–73,6 | L16–L17 | 64,1 đóng băng "Khoan đã", đáp án sai hợp lý · 70,0 hậu quả |
| Vì vậy | 74,4–79,1 | L18 | ô ý chính |
| Trả lời câu hỏi lõi | 80,9 (85 %) | L19 | tem SAI cho ngộ nhận thứ hai |
| Kết + nối vòng | 86,6–90,6 | L20 | khung cuối là cảnh bếp, giống khung đầu |
| Nguồn | 90,6–95,1 | | |

Khoảng dài nhất giữa hai móc lại: 10,9 s. Lời đọc 74 % thời lượng.

## 5. Danh sách cảnh

| Cảnh | Câu | Khung | Máy quay và chuyển động |
|---|---|---|---|
| hook | L01–L02 | toàn cảnh bếp, tủ lạnh 2 cánh cửa mở toang, hơi lạnh trắng tràn ra sàn, nhiệt kế treo tường (chỉ hiện biểu tượng, không số) | đẩy chậm vào tủ; khung 0 đã có hơi tràn |
| reveal | L03–L05 | vỏ tủ chuyển trong suốt, thấy vòng ống | tiếp tục đẩy vào trung cảnh; ở L05 các "hạt nhiệt" cam bay từ đồ ăn vào ống |
| evap | L06–L07 | cận dàn lạnh trong tủ, giọt môi chất #9FD8F5 bay hơi | cận, lia theo ống |
| temp | L08–L09 | cận ngăn mát, đồ ăn, ô "?" | đẩy chậm; ở L09 cảnh tưởng tượng nhỏ: đĩa thức ăn ngoài phòng, chấm vi khuẩn nhân đôi (ghi "MINH HOẠ") |
| quiz | L10–L11 | trung cảnh, môi chất nóng #F59A7A trong ống, phòng nóng phía sau | gần như đứng yên, rung rất nhẹ khi đếm ngược |
| comp | L12 | cận máy nén ở đáy sau tủ, máy nén rung, ống chuyển cam | máy quay thấp hơn đáy tủ |
| cond | L13–L14 | thành bên tủ trong suốt, dàn ống uốn chữ chi sáng cam, sóng nhiệt bay ra | lia dọc thành bên |
| valve | L15 | cận ống mao nhỏ, màu ống chuyển từ cam sang xanh lạnh | cận, đẩy theo dòng |
| twist | L16–L17 | đóng băng hình 0,4 s; rồi máy nén "thở" ra nhiệt cam thêm | cắt thẳng sang trung cảnh |
| wide | L18 | cả vòng chạy, mũi tên nhiệt trong → ngoài | lùi ra rộng |
| open | L19 | toàn cảnh bếp: trước tủ có vùng xanh mát nhỏ, cả phòng ngả cam | đẩy rất chậm |
| end | L20 | cảnh bếp, cửa tủ khép lại, quạt trần quay | về đúng góc máy của khung 0 |

**Tên kênh trên vật (5.8):** in ở giữa tấm che chân tủ phía trước (dải nhựa #4B5263 dưới đáy), như logo hãng; chữ #F4EDE2, cao chữ hoa khoảng 24 px ở cảnh toàn. Không in lên cửa vì cảnh đầu cửa mở toang, và không in lên vỏ vì vỏ chuyển trong suốt; tấm chân tủ giữ nguyên màu nên tên thấy được ở mọi cảnh toàn và trung. Ví dụ này để `"channel": ""`: khi dùng thật, AI phải hỏi tên kênh trước.

## 6. Chữ trên hình

| id | chữ trên hình | nguồn |
|---|---|---|
| L01 | tiêu đề: Mở toang tủ lạnh / phòng có [mát hơn]? | F6 |
| L04 | thẻ ngộ nhận “TỦ LẠNH TẠO RA LẠNH” + tem SAI | F1 |
| L05 | – | F1 |
| L06 | thẻ mục: 1 · BAY HƠI; nhãn: MÔI CHẤT LẠNH | F2 |
| L07 | nhãn: DÀN BAY HƠI | F2, F3 |
| L08 | ô ? lật ra ≤ 4 °C | – |
| L09 | ô số: ×2 / 20 PHÚT | F7, F8 |
| L11 | thẻ câu đố: A. LÀM NÓ LẠNH THÊM · B. NÉN CHO NÓ NÓNG HƠN PHÒNG · C. CHẲNG CẦN LÀM GÌ (đúng: B); đếm ngược 3 s | – |
| L12 | lật đáp án; thẻ mục: 2 · NÉN NÓNG; nhãn: MÁY NÉN | F2 |
| L13 | thẻ mục: 3 · NHẢ NHIỆT | F2 |
| L14 | nhãn: DÀN NÓNG TRONG THÀNH TỦ | F4 |
| L15 | thẻ mục: 4 · TỤT ÁP; nhãn: ỐNG MAO | F2 |
| L17 | ô ý chính: NHIỆT ĐỔ RA > NHIỆT LẤY VÀO | F5 |
| L18 | ô ý chính: BƠM NHIỆT: TRONG → NGOÀI | F1, F5 |
| L19 | thẻ ngộ nhận “MỞ TỦ CHO MÁT PHÒNG” + tem SAI | F6 |


Dải nguồn cuối: "Nguồn: FDA; Penn State EGEE 102; ĐH Illinois; IKEA; HyperPhysics."

## 7. Tiếng động

| Giây (ước) | Tiếng |
|---|---|
| 0,0 | ù nhẹ của máy nén + gió hơi lạnh (nhiễu lọc thấp) |
| 5,7 | vút (nhìn vào bên trong) |
| 8,3 | "bùm" thấp + tem SAI |
| 24,5 / 27,9 | "xoẹt" + ding nhẹ khi ô "?" lật ra 4 °C |
| 37,7–40,6 | "pốp" từng thẻ câu đố; tích ×3; nhạc hạ còn −30 dB |
| 44,4 | ding (đáp án B) |
| 49,5 | máy nén ù to hơn 3 dB trong 2 s |
| 64,1 | đĩa xước, nhạc dừng 0,4 s |
| 80,9 | "bùm" thấp + tem SAI |
| 86,6 | tiếng cửa tủ đóng "tách", nhạc mờ ra |

## 8. Ảnh bìa và chữ đăng bài

- Ảnh bìa: khung 0 (tủ mở toang, hơi lạnh tràn), chữ "Mở toang tủ lạnh / phòng có **mát hơn**?" với "mát hơn" trong ô vàng.
- Chữ đăng:
  > Mở toang tủ lạnh giữa trưa hè, phòng mát hơn hay nóng hơn? Đoán trước rồi xem tới cuối nhé.
  > Bên trong tủ lạnh không có "máy làm lạnh" nào cả, chỉ có một vòng ống khuân nhiệt đi.
  > Nguồn: FDA, Penn State, ĐH Illinois, IKEA. #khoahoc #tulanh

## 9. Tự kiểm tra (theo phần 9 của prompt)

| # | Mục | Kết quả |
|---|---|---|
| 1 | Khung 0 có vật, tiêu đề, chuyển động | Đạt (hơi lạnh tràn từ khung 0) |
| 2 | Câu 1 ≤ 11 tiếng, xong trước giây 3 | Đạt: 10 tiếng, xong ở 2,6 s |
| 3 | Tiêu đề, câu 1, ảnh bìa cùng một ý | Đạt |
| 4 | Lời hứa được trả | Đạt: L02 → L19 |
| 5 | Nhìn vào bên trong trước giây 10 | Đạt: 5,7 s |
| 6 | Bất ngờ 1 trước giây 20 | Đạt: 8,3 s |
| 7 | Móc lại ≤ 15 s | Đạt: dài nhất 10,9 s |
| 8 | Câu đố A/B/C, dừng 3 s | Đạt: 37,7 s (40 %); hai lựa chọn sai đều sai theo nguồn |
| 9 | Câu hỏi lõi ở 75–90 % | Đạt: 85 % |
| 10 | Hài hước gắn nội dung | Đạt: "khuân nhiệt", "đổ mồ hôi", "khoan đã" |
| 11 | Câu ≤ 25 tiếng | Đạt: dài nhất 24 (L09) |
| 12 | Lời đọc 70–78 % | Đạt: 74 % |
| 13 | Khung cuối khớp khung đầu, không "cảm ơn đã xem" | Đạt |
| 15–17 | Sự thật có nguồn, đúng mức chắc chắn, ngộ nhận có tem SAI | Đạt: 8 dòng FACTS, 2 tem SAI |
| 19 | Không câu kéo | Đạt: tiêu đề được trả lời ở L19 |
| – | Độ dài 90 s ±10 % | Đạt: 95,1 s ước lượng (318 tiếng, sát trần; nếu đọc thật dài hơn thì bỏ vế so sánh ở L07 hoặc gộp L13 vào L12) |
| – | Chưa kiểm | Mục 14 (đọc to), 20–29 (hình, tiếng, file) cần dựng thật |

## 10. Điều rút ra khi thử (đã sửa vào prompt)

1. Bản nháp đầu dài 101 s và cảnh nhìn vào bên trong ở giây 14, vì có 4 câu trước nó. Đã thêm **ngân sách tiếng cho từng nhịp** vào bảng nhịp (trước cảnh nhìn vào bên trong tối đa khoảng 30 tiếng).
2. Câu 1 dài 13 tiếng đọc xong ở 3,3 s: luật "14 tiếng, trước giây 3" tự mâu thuẫn ở tốc độ 4,5 tiếng/s. Đã đổi thành **tối đa 11 tiếng**.
3. Đoạn "cơ chế 2 → Vì vậy" bản đầu có khoảng 20 s không móc lại. Cách sửa hay nhất là **cú lật "đáp án sai hợp lý"** (L16 "Khoan đã… thì phải giữ nguyên chứ?") mở lại câu đố treo trước khi giải. Đã thêm vào thực đơn.
4. Mẹo bảo quản (4 °C, vi khuẩn) đặt cuối làm video kéo dài sau khi đã có đáp án. Chuyển lên giữa làm "đoán con số" thì vừa là móc lại vừa giữ phần kết gọn. Đã thêm luật: sau câu trả lời lõi chỉ còn tối đa 2 câu.
5. "Ở ngăn đông" và "phía sau tủ" là chi tiết bố trí không đúng với mọi tủ. Đã thêm luật: vị trí bộ phận chỉ nói cụ thể khi có nguồn, còn lại nói chung ("bên trong tủ", "nhiều tủ").
