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

Từ thư mục dự án sau khi đã biên dịch timeline và duyệt hình, chạy

```powershell
node ../../kid_mv/kit/render.mjs check
node ../../kid_mv/kit/render.mjs video picture.mp4
```

Lệnh đầu báo thiết bị, trình vẽ, phông chữ và MSAA. Bộ dựng Node thử mở WebGL 2 và đọc lại một pixel trên GPU. Nếu thành công, GPU dựng hình trong lúc CPU tính chuyển động, vẽ chữ và mã hóa H.264 của khung trước. Mặc định giữ nguyên độ phân giải, số mẫu khử răng cưa WebGL, nhịp khung và bộ mã hóa libx264 của dự án. Xem bảng dưới để chọn chất lượng.

| Cấu hình | Mục đích |
|---|---|
| Bỏ `delivery` hoặc đặt `"master"` | Giữ cách mã hóa mặc định H.264 medium, CRF 18. |
| `"playback"` | H.264 veryfast, CRF 19, yuv420p, tối đa hai giây giữa hai khung chính, chỉ mục MP4 đầu tệp. Áp dụng với bộ dựng Node mặc định, kể cả khi chạy qua build.sh. |

### Thiết bị và dựng song song

- Khi thiếu GPU, trên Linux có SwiftShader bộ dựng có thể giữ đường dựng WebGL bằng phần mềm. Nếu thiếu cả WebGL, bộ dựng dùng Skia Canvas2D với camera trực giao và các lớp 2D chuẩn của `Kids.painter`. Bộ lọc ảnh và đường biên có thể khác đôi chút giữa Skia và WebGL. Dùng cùng thiết bị cho bản duyệt và bản giao. Shader, hình học 3D tùy biến và vật liệu ngoài mẫu cần WebGL.
- `--cpu` dùng Canvas2D, kể cả khi không cài được gói `gl`. Vẫn cần `@napi-rs/canvas` và gói nhị phân đúng hệ điều hành, nên dùng `npm ci` bình thường. `--gpu` yêu cầu GPU thật và báo lỗi nếu không có. Bỏ cả hai cờ để tự chọn.
- `--jobs=auto` dùng một tiến trình vẽ khi chạy WebGL. Với Canvas2D, bộ dựng chọn từ một đến bốn tiến trình dựa trên số luồng CPU, bộ nhớ trống, kích thước và số khung. `--jobs=2` chia việc vẽ theo khung chẵn, lẻ. Mỗi tiến trình cần bộ nhớ riêng cho cảnh. Tất cả đưa hình chưa nén vào một bộ mã hóa theo đúng thứ tự. Cảnh tùy biến cần tính được trạng thái từ thời gian tuyệt đối. Nếu cảnh phụ thuộc trạng thái khung trước hoặc dùng số ngẫu nhiên không đặt hạt giống, chọn `--jobs=1`.
- `--encoder=auto` và `--encoder=cpu` giữ libx264. Chỉ dùng `--encoder=hardware` khi chấp nhận khác biệt do bộ mã hóa. Lệnh này thử mã hóa thật bằng FFmpeg ở kích thước và tốc độ đích, rồi quay về libx264 nếu không có bộ mã hóa phù hợp. Để kiểm tra riêng một bộ mã hóa, dùng `--encoder=nvenc`, `qsv`, `amf`, `mf` hoặc `videotoolbox`. Khi chỉ định đích danh, lỗi thiết bị sẽ dừng lệnh. Không đổi trình mã hóa giữa các đoạn.
- Trong `build.sh`, dùng biến `GPU=auto|0|1`, `JOBS=auto|N`, `ENCODER=auto|cpu|hardware`. Trình duyệt tùy chọn `--browser` dùng một tiến trình và giữ cấu hình medium CRF 18 khi xuất bằng libx264.

### Kiểm tra chất lượng và đo tốc độ

Bộ dựng ghi vào tệp tạm rồi kiểm tra codec, kích thước, số khung, thời gian bắt đầu và thời lượng từng khung trước khi thay tệp đích. Mọi lệnh video vẫn kiểm tra dự án và các điều kiện duyệt. Khi `grain: false` trên WebGL, các vùng có chữ và watermark được chuyển qua Canvas theo từng dải. Dùng `--full-overlay` để chạy đường vẽ toàn ảnh. Với hàm overlay chỉ vẽ hình và không thay đổi trạng thái cảnh, thêm `--verify-overlay` để vẽ cả hai cách trên cùng dữ liệu GPU và dừng nếu bất kỳ điểm ảnh nào khác. Chế độ này tốn thời gian hơn và chỉ dùng cho kiểm thử.

Chạy từ gốc CreorKit trên cùng máy và cùng cảnh thử, khi không có tác vụ dựng khác

```powershell
node kid_mv/tools/benchmark_render.mjs --frames=720 --runs=3
node kid_mv/tools/benchmark_render.mjs --frames=240 --cpu --jobs=1
node kid_mv/tools/benchmark_render.mjs --frames=240 --cpu --jobs=2
node kid_mv/tools/benchmark_render.mjs --frames=240 --gpu --verify-overlay
```

Thời gian gồm khởi động, dựng và ghi MP4. Công cụ giải mã lại dấu số thứ tự trên từng khung để phát hiện đảo hình, thiếu, lặp hoặc sai thứ tự. Tốc độ dựng đo bằng `medianRenderFps` khác với tốc độ phát được đặt trong `song.json`.

Thông số VBV của `playback` đặt `maxrate` ở 8 Mbit/s cho 1080p30 và 12 Mbit/s cho 1080p60. Ở 720p các giá trị lần lượt là 5 và 7,5 Mbit/s. Kích thước bộ đệm bằng lượng dữ liệu trong hai giây ở mức này. Bitrate của một khoảng ngắn có thể vượt giá trị đó. Các con số là lựa chọn mã hóa của CreorKit. Xem tùy chọn [mã hóa FFmpeg](https://ffmpeg.org/ffmpeg-codecs.html) và [đặt chỉ mục MP4 ở đầu tệp](https://ffmpeg.org/ffmpeg-formats.html#Fragmentation).

## Phân biệt giật do cảnh và do phát video

- Nếu giật đúng ở một mốc mỗi lần, kiểm tra camera trước và sau mốc đó bằng [kiểm tra chuyển cảnh](kids-world.md). Tăng fps vẫn giữ nguyên cú nhảy khi cảnh đặt lại tâm hoặc zoom. Với chuyển động liên tục dùng `world.camera` và giữ nhân vật ở trong cảnh qua mốc đổi câu.
- Nếu cánh hoặc miệng đổi dáng theo ý đồ, kiểm tra riêng đường đi của thân. Ví dụ, dùng sóng sin liên tục cho độ cao thân khi bước đi, tránh dựa vào chỉ số nguyên của hình chân.
- Nếu giật lúc khác nhau trên cùng đoạn, kiểm tra bộ đếm khung bị bỏ của trình phát. Thử 1280×720 ở 60 fps trên thiết bị giải mã yếu, hoặc 30 fps với đường máy chậm hơn.
- Kiểm tra hồi quy từ thư mục kid_mv bằng `python -B -m unittest kit.test.test_kids_playback` trong môi trường có PyAV, FFmpeg và bộ dựng Node. Phép thử giải mã một đoạn có vật thể đi đều, đo từng vị trí và thời gian hiển thị. Nó không đo khả năng phát trên thiết bị người xem.
