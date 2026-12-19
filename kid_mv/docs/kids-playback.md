# Dựng và kiểm tra chuyển động cho MV

Chế độ `kid_mv` trong [bộ dựng Node](../kit/render.mjs) tính vị trí máy quay, đạo cụ và nhân vật tại thời điểm `frame / fps`. Chọn tốc độ khung trong `song.json` trước khi tạo timeline. Để kiểm tra chuyển động ngang nhanh trên màn hình 60 Hz, ghép các trường sau vào dự án.

```json
{
  "w": 1920,
  "h": 1080,
  "fps": 60,
  "grain": false,
  "delivery": "playback"
}
```

Mỗi giây được dựng trực tiếp từ 60 thời điểm. Giữ nguyên mốc nhạc theo giây. Bỏ `poseFps` khi cần nội suy tư thế ở mỗi khung. Có thể giữ một hình miệng hoặc một dáng vẽ trong nhiều khung, miễn vị trí toàn thân, đạo cụ và camera được tính liên tục. Tắt vân giấy giúp giảm chi tiết mà bộ nén cần mã hóa.

## Xuất một đoạn ngắn

Trong thư mục của bài, chọn Python của môi trường âm nhạc và đặt `FFMPEG` theo [quy trình MV](kids-mv.md). Lệnh sau dựng đoạn từ giây 10 đến trước giây 13 ở 60 fps.

```sh
python ../../kid_mv/kit/music_timeline.py
node ../../kid_mv/kit/render.mjs video pan-test.mp4 600 780
```

Đổi giới hạn thành `300 390` cho cùng đoạn ở 30 fps sau khi thay `fps` và tạo lại timeline. So hai clip ở tốc độ 1× trên thiết bị đích. Sau khi duyệt, chạy `sh ../../kid_mv/kit/build.sh picture.mp4` và xem [cách ghép nhạc](kids-mux.md).

## Chọn cấu hình

| Cấu hình | Mục đích |
|---|---|
| Bỏ `delivery` hoặc đặt `"master"` | Giữ cách mã hóa mặc định H.264 medium, CRF 18. |
| `"playback"` | H.264 veryfast, CRF 19, yuv420p, tối đa hai giây giữa hai khung chính, chỉ mục MP4 đầu tệp. Áp dụng với bộ dựng Node mặc định, kể cả khi chạy qua build.sh. |

Thông số VBV của `playback` đặt `maxrate` ở 8 Mbit/s cho 1080p30 và 12 Mbit/s cho 1080p60. Ở 720p các giá trị lần lượt là 5 và 7,5 Mbit/s. Kích thước bộ đệm bằng lượng dữ liệu trong hai giây ở mức này. Bitrate của một khoảng ngắn có thể vượt giá trị đó. Các con số là lựa chọn mã hóa của CreorKit. Xem tùy chọn [mã hóa FFmpeg](https://ffmpeg.org/ffmpeg-codecs.html) và [đặt chỉ mục MP4 ở đầu tệp](https://ffmpeg.org/ffmpeg-formats.html#Fragmentation).

## Phân biệt giật do cảnh và do phát video

- Nếu giật đúng ở một mốc mỗi lần, kiểm tra camera trước và sau mốc đó bằng [kiểm tra chuyển cảnh](kids-world.md). Tăng fps vẫn giữ nguyên cú nhảy khi cảnh đặt lại tâm hoặc zoom. Với chuyển động liên tục dùng `world.camera` và giữ nhân vật ở trong cảnh qua mốc đổi câu.
- Nếu cánh hoặc miệng đổi dáng theo ý đồ, kiểm tra riêng đường đi của thân. Ví dụ, dùng sóng sin liên tục cho độ cao thân khi bước đi, tránh dựa vào chỉ số nguyên của hình chân.
- Nếu giật lúc khác nhau trên cùng đoạn, kiểm tra bộ đếm khung bị bỏ của trình phát. Thử 1280×720 ở 60 fps trên thiết bị giải mã yếu, hoặc 30 fps với đường máy chậm hơn.
- Kiểm tra hồi quy từ thư mục kid_mv bằng `python -B -m unittest kit.test.test_kids_playback` trong môi trường có PyAV, FFmpeg và bộ dựng Node. Phép thử giải mã một đoạn có vật thể đi đều, đo từng vị trí và thời gian hiển thị. Nó không đo khả năng phát trên thiết bị người xem.
