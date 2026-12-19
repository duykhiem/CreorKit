# Làm MV hoạt hình thiếu nhi trong CreorKit

**Có nhạc Suno kèm lời** · Làm theo [Director cho Claude/Codex](director/README.md). Dùng `--director` để sinh hồ sơ sáng tác và timeline. Khi đã bật Director, đặt kịch bản trong `direction.json`. Cách viết `shots` trong `song.json` bên dưới dành cho chế độ thủ công.

**Bắt đầu một bài mới** với [tạo hình 2D theo tư thế](kids-cels.md), [kịch bản theo câu hát](kids-story.md), [đường máy và chuyển cảnh](kids-world.md), [kiểm tra phát 60 fps](kids-playback.md) và [ghép nhạc cục bộ](kids-mux.md).

[Thiết kế nhân vật và góc mặt](kids-character.md) · [Cử chỉ, chuyển tiếp và chạm đạo cụ](kids-animation.md) · [Phân tích bài hát](kids-music.md) · [Căn lời và khẩu hình](kids-lyrics.md)

Chế độ `kid_mv` dùng Three.js và bộ dựng sẵn có. Nhân vật được vẽ theo từng bộ phận, đặt trên các lớp có thứ tự, chuyển động bằng khớp. Bộ mẫu gồm một bé, một cáo, một thỏ, hai bối cảnh và một đoạn phân cảnh minh họa 16 giây. Dùng đoạn mẫu để học cú pháp rồi viết lại theo bài hát thực tế.

## Lời yêu cầu có thể gửi cho Claude Code hoặc Codex

> Đọc AGENTS.md và docs/director/README.md. Từ bản thu và lời, tự viết ba ý tưởng, chọn một, dàn cảnh và kiểm tra chuyển vai. Gửi phân cảnh và ba ảnh mẫu trước khi dựng toàn bài và ghép nhạc. Chỉ đặt tên kênh ở watermark.

### Khi muốn dàn cảnh thủ công

> Đọc AGENTS.md và docs/kids-mv.md. Dùng kid_mv cho kênh «tên kênh của tôi». Nhạc thành phẩm ở «đường dẫn tới WAV hoặc MP3», lời ở «đường dẫn». Tôi sẽ ghép nhạc. Hãy chia cảnh theo từng câu, dùng màu ấm ở đoạn vui và biểu cảm tinh tế ở đoạn kể chuyện. Tạo động tác và đạo cụ riêng cho nội dung bài, giữ nhân vật nhất quán. Gửi bảng mốc và ba khung hình để tôi duyệt trước khi dựng cả bài.

Nếu chỉ đang sửa kit, không hỏi tên kênh. Nếu đang làm video, thiếu tên kênh phải hỏi trước rồi chờ. Không gửi nhạc, lời hoặc hình lên dịch vụ bên ngoài. Giữ toàn bộ nội dung của bài trong `videos/<slug>/`. Không tự đăng, commit hay push. Chỉ dùng tài nguyên miễn phí có quyền sử dụng, ghi nguồn vào FACTS.md khi có tài sản ngoài hoặc khẳng định thực tế. Không đưa nội dung từ video tham khảo vào bản dựng.

## Chuẩn bị và tạo dự án

Với nhạc Suno và lời gốc, dùng [lệnh nhập cả hai tệp](kids-music.md#nhập-nhạc-suno-và-lời-gốc). Lệnh tạo mẫu không kèm tệp bên dưới dùng để xem ví dụ 16 giây.

Cần Node 22+, Python 3.10+, FFmpeg có libx264 và Git Bash nếu chạy build.sh trên Windows. Cài gói Node một lần từ gốc repo bằng `npm ci --prefix kid_mv/kit`. Không cần tải Chromium, model giọng, dịch vụ trả phí hoặc gọi API Suno. Nếu bước cài hoặc tải bị chặn, dừng và báo lệnh cùng thông báo lỗi theo AGENTS.md.

Từ gốc repo, thay tên kênh bằng tên đã xác nhận. Trên Windows có thể đổi `python` thành `py -3`.

```sh
python kid_mv/tools/new_video.py mua-dau-he --channel "Tên kênh đã xác nhận"
cd videos/mua-dau-he
```

Lệnh tạo bản sao [song.json](../examples/kids-mv/song.json) và [scene.js](../examples/kids-mv/scene.js), giữ tệp cũ trừ khi dùng `--force`. Không đặt cả script.json và song.json trong một dự án. Từ đây chạy lệnh trong thư mục bài.

## Làm việc theo bài hát

1. Thêm `"audio": "bai-hat.wav"` hoặc đường dẫn cục bộ tuyệt đối vào song.json. Trên Windows dùng dấu / hoặc gạch chéo ngược đã escape trong JSON. WAV PCM dùng Python wave. Với MP3 hoặc WAV không được wave hỗ trợ, FFmpeg giải mã để đo thời lượng. Không tự cắt khoảng im lặng. Nếu chưa có nhạc, bỏ audio và đặt duration theo giây cho bản nháp.
2. Dùng [phân tích nhạc](kids-music.md) để ước lượng phách và đoạn từ bản thu hoặc tự đặt mốc. Với nhịp đều, dùng `"bpm": 120, "offset": 0.32` với offset là thời điểm phách đầu. Beats thủ công ưu tiên hơn BPM. Xóa cả beats, bpm và offset của mẫu nếu muốn tự dò. BPM mặc định 110 chỉ là giá trị thử. Khi chưa nghe được nhạc, nói rõ các mốc là ước lượng. Có thể đối chiếu với sóng âm trong [Audacity](https://manual.audacityteam.org/man/importing_and_exporting_labels.html).
3. Lập bảng gồm mốc, câu hát, nhân vật, hành động chính, điểm chạm, cỡ cảnh. Viết shots mới, bỏ các câu mẫu. Dùng [hướng dẫn hình ảnh](kids-style.md) để chọn màu, độ tương phản và nhịp giữ dáng. Một câu nên có một hành động đọc được khi tắt chữ. Đoạn dạo có thể kể chuyện bằng hướng mắt, đạo cụ và cận cảnh. Đổi tư thế hoặc góc nhìn khi điệp khúc quay lại.
4. Dùng một mã cố định cho mỗi nhân vật. Dàn cảnh theo ý nghĩa của lời. Ví dụ, trước khi chỉ lên bầu trời, cho mắt nhìn lên, sau đó mới đưa tay và cắt sang chi tiết. Đặt điểm chạm của động tác vỗ vào phách, kiểm ở cả khung trước và sau.

## Tra cứu song.json

| Trường | Ý nghĩa |
|---|---|
| channel | Chỉ dùng làm watermark phía dưới. Không in tên lên áo hoặc đạo cụ. |
| w, h, fps | Mặc định 1920, 1080, 30. Có thể thử 960×540. Kích thước chẵn, tỉ lệ 16:9. |
| poseFps | Để trống để diễn mỗi khung. Thử 12 để giữ dáng giật bậc có chủ đích. Máy quay vẫn chạy đủ fps. Bỏ trường này nếu điểm chạm cần đúng từng khung. |
| cast | Vai theo ID. Ngoài fox, rabbit và child có duck, bird, cat, pig, mouse, rooster, bee, dinosaur. Tám loài này hỗ trợ style cel mặc định và rig. Vai khai báo sau đứng trước. |
| story, performances, paths | Sự kiện theo lời và đường đi xuyên cảnh. Dùng actors rỗng khi có performances. Khi cả hai điều khiển một vai, performance đang hoạt động được ưu tiên. |
| world | camera theo thời gian toàn bài, anchors, windows và landscape. Thay camera của từng cảnh khi có world.camera. |
| delivery | playback dùng H.264 có giới hạn tốc độ bit và mốc tua 2 giây trong renderer Node. Muốn xuất 60 fps cần đặt thêm fps bằng 60. |
| palette, grain | Ghi đè màu HEX của [bảng màu nền](../kit/web/kids/sets.js) như `{"sky":"#bfe7ed","roof":"#cf674f"}`. Đặt grain bằng false để tắt vân giấy. |
| shots | Mỗi mục có start tuyệt đối, bắt đầu từ 0 và tăng dần. Cảnh kết thúc ở start tiếp theo hoặc cuối bài. Chọn set là orchard hoặc veranda. rain bật mưa và thay ánh sáng. |
| camera, toCamera | Trong từng cảnh, `[x,y,zoom]` là tâm và độ phóng từ 1 trở lên, mặc định [800,450,1]. Chuyển mềm đến toCamera. Sân khấu 1600×900, gốc trên trái, y tăng xuống dưới. Khi lia xa kiểm tra mép phông. |
| actors | Trong từng cảnh, theo ID trong cast. Bắt buộc x, y ở chân. Tùy chọn toX, toY, scale, flip, phase (đơn vị phách), action, mood, mouth, keys. Vai vắng mặt sẽ ẩn. |
| action | idle, walk, wave, dance, clap, hop, point, listen, sing. Với walk dùng toX, tránh bước quá dài và chia cảnh ở điểm dừng. Động tác sing mặc định mô phỏng theo phách. |
| mood | smile, joy, surprise, worried, sleep. |
| keys | Mốc at tính bằng giây **từ đầu cảnh**. Đổi action, mood, mouth tức thời. Nội suy lookX, lookY (−1 đến 1), tilt, leftArm, rightArm, leftElbow, rightElbow (radian). Đặt góc ban đầu nếu muốn nội suy ngay từ đầu. Trái và phải tính theo hình trước khi flip. |
| voiceEvents | Gắn mốc nguồn âm theo [quy tắc khẩu hình](kids-lyrics.md). Gán `character_song` cho vai hát trên hình, `song` cho giọng nền. |
| lyrics | Mảng ở gốc gồm start, end tuyệt đối và text, không chồng nhau. Dùng music.karaoke và words để nhấn từng tiếng. Đặt [] và bỏ nguồn lời tự động để tắt. |
| callout | Trong cảnh, ví dụ `{"actor":"dot","text":"Bộp!"}`. Chữ nhấn đi theo đầu nhân vật. Chỉ dùng từ ngắn. |

## Mở rộng bằng code trong scene.js của bài

Các đối tượng trong thư viện có thể gắn đạo cụ, thay đổi lớp hoặc thay hình dạng bằng code. Ví dụ sau tạo hạt sáng bay theo tay cáo. Đặt mã trong bản sao scene.js, giữ đúng ID nhân vật của bài. Mỗi khung tính lại từ t hoặc beat, tránh cộng dồn vị trí và tránh Math.random trong update vì bộ dựng chia nhiều tiến trình.

```js
export function build(context) {
  return context.Kids.stage(context, ({art, cast, brushes, group}) => {
    const hand = cast.get('dot').arms[1].elbow;
    const spark = group(hand, 0, 94);
    art(spark, 400, -28, -28, 56, 56, c => {
      const {path} = brushes(c);
      path([[0,-24],[6,-6],[24,0],[6,6],[0,24],[-6,6],[-24,0],[-6,-6],[]],
           '#ffe87a', '#a65721', 2);
    });
    return ({beat, shot}) => {
      spark.visible = shot.actors.dot?.action === 'wave';
      spark.rotation.z = beat * 0.8;
      spark.scale.setScalar(1 + 0.12 * Math.cos(beat * Math.PI * 2));
    };
  });
}
```

Callback nhận thêm root, sets, THREE, TL. Dùng art(parent, thứTự, x, y, rộng, cao, hàmVẽ, mậtĐộ) để tạo mặt phẳng có texture một lần. Trong path, cặp số đầu di chuyển bút, mảng 2 số tiếp theo tạo đường thẳng, 4 hoặc 6 số tạo đường Bézier, [] đóng nét. Thứ tự nền từ −40 đến −20, nhân vật đầu từ 20, mỗi vai tăng 30, hoa tiền cảnh 9000. Muốn thay phông, ẩn các con trong sets.get(id).set và tự vẽ các lớp mới. Có thể dùng nhóm và khớp riêng, hoặc thay hình từng bộ phận trong callback. Bản mẫu chưa có tự sinh nhân vật từ văn bản hoặc tự tạo góc nghiêng từ chính diện.

## Kiểm tra và duyệt

```sh
python ../../kid_mv/kit/music_timeline.py
node ../../kid_mv/kit/kids_qa.mjs
node ../../kid_mv/kit/render.mjs check
node ../../kid_mv/kit/render.mjs still 0 mo.png 4 dong-tac.png 10.8 can.png
```

Đổi 4 và 10.8 thành mốc đúng bài. Xem cả ba hình, kiểm mắt, tay, chân, vân, chữ Việt, tên kênh, mép cảnh và màu thu nhỏ. Sửa và gửi ba ảnh rồi **chờ người dùng đồng ý**. Sau khi duyệt, chạy trong Git Bash trên Windows hoặc sh trên Linux/macOS.

```sh
sh ../../kid_mv/kit/build.sh picture.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -show_entries format=duration picture.mp4
```

Nếu FFmpeg không ở PATH, bộ dựng Node tìm trong môi trường `.venv-music` của engine. Có thể đặt `FFMPEG` trỏ thẳng đến tệp chạy. Trong Git Bash dùng đường dẫn dạng `C:/.../ffmpeg.exe`. Có thể đặt PYTHON trỏ tới python.exe để bỏ qua alias Windows Store. Với PowerShell, sau khi đã tạo timeline và duyệt hình có thể chạy trực tiếp `node ../../kid_mv/kit/render.mjs video picture.mp4`. Xem [GPU, CPU và đo tốc độ](kids-playback.md#thiết-bị-và-dựng-song-song).

Giao picture.mp4 không âm thanh và markers.tsv (nhãn Audacity, giây bắt đầu, giây kết thúc, nội dung). Ghép đúng bản nhạc từ khung 0. Kiểm tra số khung bằng ceil(duration × fps), độ lệch cuối dưới một khung, nhịp gõ ở đầu, giữa, cuối và các điểm chuyển cảnh. Ghi rõ đã nghe hay chưa, mốc nào đặt tay hoặc ước lượng. Không tự công bố.

## Kiểm thử khi sửa thư viện

Chạy ở gốc repo.

```sh
node --test kid_mv/kit/test/*.test.mjs
cd kid_mv
python -B -m unittest discover -s kit/test
```

Đối chiếu một khung khi dựng tuần tự, nhảy đến cuối rồi tua lại. Xem thêm [đánh giá các thư viện nguồn mở](kids-opensource.md).
