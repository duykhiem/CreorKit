# Ví dụ 2: Bồn rửa tắc vì dầu mỡ, "Khối mỡ nặng 130 tấn từ đâu ra?"

Bản thử thứ hai của `../../PROMPT.md`, chủ đề là một **vấn đề đời thường** (khác ví dụ 1 là một đồ vật). Chỉ chữ, chưa đọc lời, chưa dựng hình. Mốc giây ước lượng ở 4,5 tiếng/giây bằng `explainer_3d/tools/estimate.py`. Kịch bản máy đọc được: `script.json` trong thư mục này.

## 0. Phiếu điền

```
CHỦ ĐỀ:            bồn rửa bát bị tắc vì dầu mỡ
LOẠI:              vấn đề đời thường
CÂU HỎI LÕI:       Vì sao bồn rửa bị tắc dù không vứt rác, và dội nước sôi có thông được không?
NGỘ NHẬN PHỔ BIẾN: dội nước sôi theo là mỡ tan, trôi sạch
SỰ THẬT ĐÃ BIẾT:   (để AI tự tìm)
ĐỘ DÀI:            90
BỐI CẢNH:          gầm bồn rửa trong bếp, rồi cống ngầm dưới phố
TÊN KÊNH:          (để trống: AI hỏi trước khi làm)
GÓC ĐÃ LÀM RỒI:    đã có nhiều video về cách lắp ống thoát sàn, nên không đi theo hướng lắp ống
```

## 1. FACTS.md

Ngày kiểm: 13/12/2026.

| # | Câu (id) | Giá trị trong video | Giá trị gốc | Nguồn | Ý chính của nguồn | Ghi chú |
|---|---|---|---|---|---|---|
| F1 | L01, L14, L15, L20 | khối mỡ 130 tấn, dài hơn 250 m, Luân Đôn, 2017 | ước tính 130 tonnes; over 250 metres; 9/2017, Whitechapel | [London Museum, "The Whitechapel Fatberg"](https://londonmuseum.org.uk/collections/london-stories/whitechapel-fatberg) | Thames Water phát hiện khi kiểm tra định kỳ cống ở Whitechapel, đông London | "khoảng" vì nguồn ghi là ước tính; lời đọc nói "nặng một trăm ba mươi tấn", nên thêm chữ "ước tính" lên ô số |
| F2 | L02, L13, L20 | kết từ mỡ nấu ăn và khăn ướt; khăn ướt làm bộ khung | – | London Museum (như trên) | Chủ yếu là mỡ nấu ăn, khăn ướt và đồ vệ sinh dính lại với nhau; khăn ướt tạo cấu trúc chính | |
| F3 | L15 | nặng ngang 11 xe buýt hai tầng | about the same as 11 double-decker buses | London Museum (như trên) | Phép so sánh do chính nguồn đưa ra | |
| F4 | L03, L05–L07, L11, L12, L16, L19 | mỡ nóng trôi xuống, nguội thì đông và làm tắc ống; nước nóng chỉ đưa mỡ đi xa hơn | – | [TCEQ (cơ quan môi trường bang Texas), "Reducing Fats, Oils, and Grease in Your Home"](https://www.tceq.texas.gov/assistance/water/wastewater/fog/home_fog.html) | Nước nóng làm tan mỡ trên bát và đưa nó vào ống cống; xa hơn trong cống, nước nguội đi và mỡ có thể làm tắc ống | L12 "mỡ của rất nhiều nhà dồn lại" là suy ra từ việc cống là cống chung (ghi ở mục suy luận bên dưới) |
| F5 | L08, L13 | vụn thức ăn và khăn ướt làm mỡ bám nhanh hơn | – | TCEQ (như trên) | Khăn ướt cho mỡ chỗ bám nên tích tụ nhanh hơn; vụn thức ăn dù không dính mỡ cũng có thể làm tắc ống trong nhà | |
| F6 | L17, L18 | lau chảo bằng giấy trước khi rửa; dầu thừa đổ vào hộp kín bỏ thùng rác | – | TCEQ (như trên) | Lau nồi chảo bằng khăn giấy khô trước khi rửa; đổ dầu vào hộp đậy kín rồi bỏ vào thùng rác | |

Suy ra từ nguồn (không phải số liệu): cống ngoài nhà là cống chung nên mỡ nhiều nhà dồn về một chỗ (L12); "y như lớp mỡ trên nồi canh để qua đêm" (L06) là quan sát đời thường minh hoạ cho F4.
Phần minh hoạ: hình dạng gầm bồn, ống chữ U, đường cống; khối mỡ dựng lại theo mô tả, không phải ảnh thật.

## 2. Ba góc kể, đã chọn góc A

| | Kiểu móc câu | Tiêu đề | Vì sao người xem tò mò |
|---|---|---|---|
| **A (chọn)** | Hậu quả thật + đổi quy mô | Khối mỡ nặng **130 tấn** từ đâu ra? | Con số khổng lồ có thật, hình ảnh lạ, rồi nối thẳng về bồn rửa nhà mình |
| B | Thói quen ai cũng làm | Dội nước sôi để **thông ống**? | Rất gần người xem, nhưng đáp án lộ quá sớm nếu đặt ở câu 1 |
| C | Bên trong có gì | Dưới **bồn rửa** có gì? | Dễ trùng các video về lắp ống thoát nước đã có |

Chọn A, và dùng B làm câu đố giữa video (L10), vì như vậy video có cả giật gân (khối mỡ) lẫn hóc búa (nước sôi).

## 3. Kịch bản

| id | giây | nhịp | thiết bị giữ chân | lời đọc | tiếng |
|---|---|---|---|---|---|
| L01 | 0,4–2,4 | moc-cau | moc-cau, doi-quy-mo | Khối mỡ này nặng một trăm ba mươi tấn. | 9 |
| L02 | 2,9–5,1 | dat-cuoc | – | Nó kết lại từ mỡ nấu ăn và khăn ướt. | 10 |
| L03 | 5,9–8,8 | dat-cuoc | dat-cuoc-ca-nhan, cau-do-treo | Bản nhỏ của nó có thể nằm ngay dưới bồn rửa nhà bạn. | 13 |
| L04 | 9,3–11,0 | kham-pha | doi-hinh-lon | Cùng xem bên trong gầm bồn nhé. | 7 |
| L05 | 12,3–15,0 | co-che-1 | the-muc | Dầu mỡ còn nóng thì lỏng, trôi tuột xuống ống rất ngoan. | 12 |
| L06 | 15,8–20,2 | co-che-1 | so-sanh-doi-thuong | Nhưng ống thì mát. Mỡ nguội đi và đông lại, y như lớp mỡ trên nồi canh để qua đêm. | 20 |
| L07 | 20,7–23,6 | co-che-1 | nhan-hoa | Lúc nóng thì hiền, nguội rồi là bám thành ống dai như đỉa. | 13 |
| L08 | 24,0–27,6 | co-che-1 | tua-nhanh | Vụn thức ăn trôi qua thì dính vào, lớp mỡ dày thêm, lòng ống hẹp dần. | 16 |
| L09 | 28,4–31,3 | cau-do | – | Nhiều người nghĩ cứ dội nước sôi theo là mỡ tan, trôi sạch. | 13 |
| L10 | 31,8–34,4 | cau-do | cau-do-abc, dem-nguoc | Vậy dội nước sôi thì chuyện gì xảy ra? Bạn chọn đi. | 12 |
| L11 | 38,3–43,6 | giai-do | lat-ngo-nhan | Đáp án là B. Nước nóng chỉ làm mỡ chảy xa hơn. Tới đoạn ống nguội phía sau, nó lại đông y như cũ. | 24 |
| L12 | 44,1–47,6 | co-che-2 | the-muc | Từ ống nhà bạn, nó ra cống chung, nơi mỡ của rất nhiều nhà dồn lại. | 16 |
| L13 | 48,5–52,7 | co-che-2 | lat-vai-tro | Và ở đây, khăn ướt mới là thủ phạm giấu mặt. Chúng làm bộ khung cho mỡ bám vào. | 19 |
| L14 | 53,6–57,6 | cu-lat | doan-so | Thử đoán xem, khối mỡ tìm thấy ở Luân Đôn năm hai nghìn mười bảy dài bao nhiêu? | 18 |
| L15 | 59,0–62,3 | cu-lat | doi-quy-mo, hau-qua | Hơn hai trăm năm mươi mét, nặng ngang mười một chiếc xe buýt hai tầng. | 15 |
| L16 | 63,2–67,6 | vi-vay | – | Vì vậy, mỡ đổ xuống ống không biến mất. Nó chỉ đi xa hơn, rồi đông lại ở chỗ khác. | 20 |
| L17 | 69,5–73,5 | meo | goi-lai, nhan-hoa | Mỡ đã thích bám, thì cho nó bám vào tờ giấy lau chảo, đừng cho bám vào ống. | 18 |
| L18 | 73,9–76,4 | meo | – | Còn dầu thừa, đổ vào hộp kín rồi bỏ thùng rác. | 11 |
| L19 | 77,2–79,7 | tra-loi-loi | lat-ngo-nhan | Và lần tới ống chảy chậm, đừng vội dội nước sôi. | 11 |
| L20 | 80,1–83,9 | ket-noi-vong | ket-noi-vong | Khối mỡ một trăm ba mươi tấn kia cũng kết lại từ chính những thứ như thế. | 17 |

Tổng ước lượng: 88,4 s (gồm 4,5 s dải nguồn).

## 4. Bảng nhịp (mốc ước lượng)

| Nhịp | Giây | Câu | Móc lại |
|---|---|---|---|
| Móc câu | 0,4–2,4 | L01 | hậu quả thật, ô số 130 TẤN, khối mỡ khổng lồ trong cống |
| Đặt cược | 2,9–8,8 | L02–L03 | 5,9 "ngay dưới bồn rửa nhà bạn", câu đố treo: vậy làm sao? |
| Khám phá bên trong | 9,3 | L04 | đổi quy mô: từ cống khổng lồ về gầm bồn nhỏ |
| Phần 1: nguội và đông | 12,3–27,6 | L05–L08 | 15,8 so sánh nồi canh · 20,7 nhân hoá "dai như đỉa" · 24,0 tua nhanh lớp mỡ dày lên |
| Câu đố | 28,4–38,3 | L09–L10 | 31,8 câu đố A/B/C + đếm ngược 3 s |
| Giải đố + phần 2 | 38,3–52,7 | L11–L13 | 38,3 tem SAI · 48,5 lật vai trò: khăn ướt |
| Cú lật | 53,6–62,3 | L14–L15 | 53,6 đoán con số · 59,0 đổi quy mô 11 xe buýt |
| Vì vậy | 63,2–67,6 | L16 | ô ý chính |
| Mẹo | 69,5–76,4 | L17–L18 | 69,5 gọi lại câu đùa "thích bám" |
| Trả lời câu hỏi lõi | 77,2 (87 %) | L19 | |
| Kết + nối vòng | 80,1–83,9 | L20 | quay về khối mỡ 130 tấn của khung đầu |
| Nguồn | 83,9–88,4 | | |

Khoảng dài nhất giữa hai móc lại: 10,5 s. Lời đọc 74 % thời lượng.

## 5. Danh sách cảnh

| Cảnh | Câu | Khung | Máy quay và chuyển động |
|---|---|---|---|
| hook | L01–L02 | cống ngầm hình vòm gạch, khối mỡ #EFE6C4 lổn nhổn lấp gần kín lòng cống, khăn ướt trắng lẫn trong; một bóng người công nhân đơn giản để so tỉ lệ | đẩy chậm dọc cống; khung 0 đã đang chuyển động |
| sink | L03–L04 | cắt thẳng về bếp, bồn rửa, tủ dưới bồn; vỏ tủ chuyển trong suốt, thấy ống chữ U và ống ra tường | đẩy vào gầm bồn |
| pour | L05 | chảo nghiêng, dầu #F2D98A chảy vào bồn, xuống ống | cận, theo dòng dầu |
| pipe | L06–L08 | cắt ngang ống: dầu nguội chuyển màu kem, bám thành ống thành lớp; vụn #9A6338 dính vào; "TUA NHANH" lớp dày dần, lòng ống hẹp lại | cận, máy quay trong lòng ống nhìn dọc |
| quiz | L09–L10 | ấm nước sôi giơ trên bồn, hơi bốc lên | gần như đứng yên |
| far | L11–L12 | nước nóng đỏ nhạt đẩy mỡ trôi xa, tới đoạn ống xa màu lạnh thì mỡ đông lại; ống nhà nối ra cống chung, nhiều ống nhà khác cùng đổ vào | lia dài theo ống, lùi rộng dần |
| sewer | L13 | khăn ướt mắc ở mối nối, mỡ bám lên thành khối | cận |
| fatberg | L14–L15 | khối mỡ khổng lồ; ô "?" lật ra > 250 M; 11 xe buýt hai tầng đơn giản xếp hàng cạnh khối mỡ | lùi ra rất rộng (đổi quy mô) |
| wide | L16 | sơ đồ cắt lớp từ bồn rửa tới cống, mũi tên mỡ đi xa | toàn cảnh |
| tip | L17–L18 | tay cầm tờ giấy lau chảo, mỡ "bám" vào giấy; đổ dầu vào hộp, hộp vào thùng rác | cận |
| end | L19–L20 | ấm nước sôi đặt xuống, rồi cắt về khối mỡ trong cống | về đúng góc máy của khung 0 |

**Tên kênh trên vật (5.8):** chỗ chính là viền trước của chậu rửa inox, chữ #3B3F4D in phẳng như dấu dập của hãng. Cảnh mở đầu (L01–L02) ở dưới cống, chưa có chậu, nên thêm chỗ thứ hai: chữ #F4EDE2 trên nắp cống gang ở đầu đường cống. Ví dụ này để `"channel": ""`: khi dùng thật, AI phải hỏi tên kênh trước.

## 6. Chữ trên hình

| id | chữ trên hình | nguồn |
|---|---|---|
| L01 | tiêu đề: Khối mỡ nặng / [130 tấn] từ đâu ra?; ô số: ≈ 130 TẤN (ƯỚC TÍNH) | F1 |
| L02 | – | F2 |
| L03 | – | F4 |
| L05 | thẻ mục: 1 · ĐỔ XUỐNG; nhãn: DẦU MỠ NÓNG | F4 |
| L06 | thẻ mục: 2 · NGUỘI & ĐÔNG; nhãn: MỠ ĐÔNG | F4 |
| L07 | – | F4 |
| L08 | nhãn: VỤN THỨC ĂN; ghi chú: TUA NHANH | F5 |
| L10 | thẻ câu đố: A. MỠ TAN, TRÔI SẠCH · B. MỠ TRÔI XA HƠN RỒI MỚI ĐÔNG · C. CHẲNG ẢNH HƯỞNG GÌ (đúng: B); đếm ngược 3 s | – |
| L11 | lật đáp án; thẻ ngộ nhận “DỘI NƯỚC SÔI LÀ SẠCH” + tem SAI | F4 |
| L12 | thẻ mục: 3 · RA CỐNG CHUNG | F4 |
| L13 | nhãn: KHĂN ƯỚT | F2, F5 |
| L14 | ô ? lật ra > 250 M | F1 |
| L15 | ô số: = 11 XE BUÝT 2 TẦNG | F1, F3 |
| L16 | ô ý chính: MỠ KHÔNG MẤT, CHỈ ĐI XA RỒI ĐÔNG | F4 |
| L17 | ô ý chính: LAU CHẢO BẰNG GIẤY | F6 |
| L18 | ô ý chính: DẦU THỪA → HỘP KÍN → THÙNG RÁC | F6 |
| L19 | – | F4 |
| L20 | – | F1, F2 |


Ghi chú: ô số ở L01 viết "≈ 130 TẤN (ƯỚC TÍNH)" để đúng mức chắc chắn của nguồn. Dải nguồn: "Nguồn: London Museum (khối mỡ Whitechapel, 9/2017); TCEQ, Texas."

## 7. Tiếng động

| Giây (ước) | Tiếng |
|---|---|
| 0,0 | tiếng nước nhỏ giọt vọng trong cống (nhiễu lọc + tiếng vang ngắn), nhạc vào ngay |
| 9,3 | vút (nhìn vào bên trong, đổi quy mô) |
| 12,3 | tiếng dầu chảy (nhiễu lọc dải hẹp, chậm hơn tiếng nước) |
| 24,0 | âm "rè" thấp dần trong lúc tua nhanh |
| 31,8–34,8 | "pốp" từng thẻ câu đố; tích ×3; nhạc hạ |
| 38,3 | ding (đáp án B), rồi "bùm" thấp + tem SAI |
| 53,6 / 59,0 | "xoẹt" + ding nhẹ khi ô "?" lật ra |
| 69,5 | "pốp" nhẹ khi mỡ "nhảy" sang tờ giấy |
| 80,1 | tiếng nước nhỏ giọt trong cống trở lại, nhạc mờ ra |

## 8. Ảnh bìa và chữ đăng bài

- Ảnh bìa: khối mỡ trong cống cạnh hàng xe buýt nhỏ, chữ "Khối mỡ nặng / **130 tấn** từ đâu ra?" với "130 tấn" trong ô vàng.
- Chữ đăng:
  > Năm 2017, dưới một con phố ở Luân Đôn, người ta tìm thấy một khối mỡ ước tính nặng 130 tấn.
  > Phiên bản nhỏ của nó có thể đang nằm dưới bồn rửa nhà bạn. Và dội nước sôi không giúp được đâu.
  > Nguồn: London Museum; TCEQ (Texas). #khoahoc #meovat

## 9. Tự kiểm tra (theo phần 9 của prompt)

| # | Mục | Kết quả |
|---|---|---|
| 1 | Khung 0 có vật, tiêu đề, chuyển động | Đạt |
| 2 | Câu 1 ≤ 11 tiếng, xong trước giây 3 | Đạt: 9 tiếng, xong ở 2,4 s |
| 3 | Tiêu đề, câu 1, ảnh bìa cùng một ý | Đạt (bản đầu "…bắt đầu từ bồn rửa?" bị bỏ vì khẳng định quá nguồn) |
| 4 | Lời hứa được trả | Đạt: L03 → L19 |
| 5 | Nhìn vào bên trong trước giây 10 | Đạt sát: 9,3 s |
| 6 | Bất ngờ 1 trước giây 20 | Đạt: khối mỡ ở 0 s, so sánh nồi canh 15,8 s |
| 7 | Móc lại ≤ 15 s | Đạt: dài nhất 10,5 s |
| 8 | Câu đố A/B/C, dừng 3 s | Đạt: 31,8 s (36 %) |
| 9 | Câu hỏi lõi ở 75–90 % | Đạt: 87 % |
| 10 | Hài hước gắn nội dung | Đạt: "trôi tuột rất ngoan", "dai như đỉa", gọi lại "thích bám" |
| 11 | Câu ≤ 25 tiếng | Đạt: dài nhất 24 (L11) |
| 12 | Lời đọc 70–78 % | Đạt: 74 % |
| 13 | Khung cuối khớp khung đầu | Đạt |
| 15–19 | Sự thật | Đạt: 6 dòng FACTS; 130 tấn ghi "ước tính" như nguồn |
| – | Độ dài 90 s ±10 % | Đạt: 88,4 s ước lượng |
| – | Chưa kiểm | Mục 14 (đọc to), 20–29 (hình, tiếng, file) cần dựng thật |

## 10. Điều rút ra khi thử (đã sửa vào prompt)

1. Móc câu kiểu "hậu quả thật" cần thêm một câu đặt cược nối về nhà người xem, nên 3 câu trước cảnh nhìn vào bên trong đã chạm giới hạn giây 10. Ngân sách tiếng trước cảnh nhìn vào bên trong (khoảng 30) là đúng chỗ phải giữ.
2. Bản đầu có lựa chọn sai "C. ỐNG BỊ NỨT". Lựa chọn này không chắc sai (nước sôi có thể hại một số loại ống nhựa), nên người xem chọn C cũng không hẳn sai. Đã thêm luật: **mọi lựa chọn sai phải sai theo chính nguồn**, không dùng lựa chọn "nửa đúng".
3. Tiêu đề bản đầu "…bắt đầu từ bồn rửa?" khẳng định nhiều hơn nguồn (khối mỡ có cả khăn ướt từ bồn cầu). Đã đổi thành câu hỏi mà video trả lời đúng ("từ đâu ra?"). Luật 2.1.7 đủ để bắt lỗi này, nhưng đã thêm ví dụ vào phần tiêu đề.
4. Đoạn "Vì vậy → mẹo" bản đầu dài 18,7 s không móc lại. Câu đùa **gọi lại** ("mỡ đã thích bám thì cho nó bám vào tờ giấy") vừa là mẹo vừa là móc lại. Đã thêm "gọi lại câu đùa" vào thực đơn.
5. Nguồn nói "ước tính" cho 130 tấn. Lời đọc giữ câu ngắn cho móc câu, còn ô số ghi "ƯỚC TÍNH". Đã thêm luật: khi lời đọc cần ngắn, mức chắc chắn có thể nằm trên ô số nhưng không được mất.
