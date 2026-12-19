# CreorKit

**[Director cho Claude Code và Codex](docs/director/README.md)** · Đưa nhạc Suno và lời, để agent viết ba ý tưởng, chọn truyện và dàn cảnh. Dùng `--director` cùng `--audio` và `--lyrics` trong chế độ kids_mv. Kit tính phách, đường máy, chuyển vai, đạo cụ và xuất bảng cảnh để xem lại. [Ví dụ chuyền chuông](examples/kids-director/direction.json).

**[Tự căn khẩu hình theo vai](docs/kids-lyrics.md)** · Khi nhập WAV/MP3 kèm TXT hoặc LRC, kit tìm mốc từng tiếng trong bản thu, điều khiển miệng theo vai và xuất `lip-sync.json` để kiểm tra những câu khó. Chạy cục bộ trong môi trường phân tích nhạc.

**Mới cho kids_mv** · [Tám loài động vật 2D và kiểm tra góc mặt](docs/kids-cels.md) · [Kịch bản theo lời hát](docs/kids-story.md) · [Chuyển cảnh và kiểm tra khung hình](docs/kids-world.md) · [Xuất 60 fps](docs/kids-playback.md) · [Ghép nhạc vào MP4](docs/kids-mux.md)

**[Làm MV hoạt hình thiếu nhi bằng Claude Code hoặc Codex](docs/kids-mv.md)** · [Mẫu song.json](examples/kids-mv/song.json) · [Nghiên cứu hình ảnh](docs/kids-style.md) · [So sánh công cụ mã nguồn mở](docs/kids-opensource.md)

Chế độ `kids_mv` có [nhân vật đa góc nhìn](docs/kids-character.md), [cử chỉ và chạm đạo cụ](docs/kids-animation.md), [dò phách và phân đoạn](docs/kids-music.md), [căn lời và khẩu hình](docs/kids-lyrics.md). Xuất MP4 ngang 1920×1080 không âm thanh để tự ghép nhạc. Chế độ mặc định vẫn tạo video giải thích dọc.

**[Dùng nhạc Suno kèm lời gốc](docs/kids-music.md#nhập-nhạc-suno-và-lời-gốc)** với `--audio` và `--lyrics`. Kit nhận WAV/MP3 và TXT/LRC, dùng trực tiếp lời đã cung cấp để căn mốc và dựng khẩu hình.

**Chạy trong sandbox** · [Các URL theo từng tính năng](docs/sandbox.md) · [Danh sách wildcard để sao chép](docs/sandbox-domains.txt) · [Tên miền cụ thể](docs/sandbox-domains-exact.txt)

**Ưu tiên model 3D miễn phí.** Đọc [tìm, xem và chọn model](docs/free3d.md). Công cụ `python tools/free3d.py search "alarm clock"` tìm bằng tiếng Anh, mở rộng các tên đồng nghĩa và tải chỉ mục Poly Haven ở lần đầu. Có thể tìm thêm trên Sketchfab, nhập ZIP Kenney và dùng vật liệu PBR. Dự án không dùng dịch vụ trả phí.

[Dựng model theo vật thật](docs/modeling.md) hướng dẫn nhập GLB cục bộ, dựng theo tiết diện, làm bề mặt mềm, chọn vật liệu và kiểm tra mặt cắt. Hai cảnh thử hình gồm [máy giặt](examples/may-giat/scene.js) và [quả lê](examples/qua-le/scene.js). Các cảnh cũ dùng chế độ ánh sáng `studio` mặc định. Đặt `CREOR_LOOK=classic` để dùng cách tô màu cũ.

Bộ prompt và mã để AI (Claude Code, Codex hay AI khác) làm **video giải thích 3D cắt lớp (cutaway)** kiểu cel-shaded, dọc 9:16, lời đọc tiếng Việt, cho Reels, TikTok và Shorts. Three.js dựng từng khung trong Node hoặc Chromium, rồi ghép bằng ffmpeg.

*A prompt and a Three.js toolkit that lets an AI agent turn a topic into a vertical, cel-shaded 3D cutaway explainer video with Vietnamese narration. Agents: start with [`AGENTS.md`](AGENTS.md).*

![4 khung dựng thử](docs/samples/4-anh-mau.png)

Tủ lạnh mẫu dựng chi tiết (`examples/tu-lanh/scene.js`), so với cảnh mẫu cũ: ![cảnh mẫu cũ, khối thô, chi tiết](docs/samples/mau-cu-va-moi.jpg)

## Dùng với AI

Clone repo rồi nói với AI, ví dụ:

> Đọc AGENTS.md trong repo này rồi làm cho tôi một video 90 giây về ấm siêu tốc: vì sao nó tự ngắt khi nước sôi. Tên kênh của tôi là "…".

AI sẽ: hỏi tên kênh nếu chưa biết, tìm nguồn và viết bảng sự thật, viết kịch bản theo luật giữ chân người xem, dựng vật bằng Three.js, gửi 3 ảnh mẫu chờ bạn duyệt, rồi dựng ra MP4. Chi tiết ở [`AGENTS.md`](AGENTS.md) và [`PROMPT.md`](PROMPT.md).

Dùng AI chỉ chat (không chạy được lệnh): dán phần 0 (đã điền) và phần 1 đến 9 của `PROMPT.md`, bạn tự chạy phần dựng trên máy.

## Cần gì

| Thứ | Ghi chú |
|---|---|
| Node.js 22 trở lên, npm | `three`, `gl` (WebGL 2 không cần trình duyệt), `@napi-rs/canvas`, font Be Vietnam Pro, cài bằng `npm install` trong `kit/` |
| Không cần trình duyệt | Hình dựng thẳng trong Node. Chromium chỉ là tuỳ chọn (`render.mjs --browser`, xem `PROMPT.md` D.4) |
| ffmpeg | có trong PATH |
| Python 3.10 trở lên | `numpy`, `soundfile`, `soxr` để trộn tiếng |
| Giọng đọc (tuỳ chọn) | VieNeu-TTS v3 Turbo, giọng "Hải Đăng", chạy CPU. Cài theo `PROMPT.md` D.4 và `python3 tools/setup_voice.py` |
| Card đồ hoạ (tuỳ chọn) | Thêm `--gpu` / `GPU=1`. Không có card thì vẽ bằng CPU (SwiftShader), 0,09 đến 0,15 s mỗi khung trên máy 4 nhân |

## Chạy thử nhanh (không cần giọng đọc)

```sh
git clone https://github.com/duykhiem/CreorKit.git && cd CreorKit
cd kit && npm install && cd ..
python3 tools/new_video.py thu --from examples/tu-lanh/script.json --channel "Tên Kênh Thử"
cd videos/thu
python3 ../../kit/timeline.py                    # chưa có giọng: thời gian ước lượng
node ../../kit/render.mjs check
node ../../kit/render.mjs still 0 khung-0.png    # 1 ảnh 1080×1920
node ../../kit/render.mjs video thu.mp4 0 90      # 3 giây đầu, không tiếng
```

Cả video có tiếng: `sh ../../kit/build.sh ten-video.mp4` (cần `pip install numpy soundfile soxr`; Windows chạy trong Git Bash).

## Trong repo

| Đường dẫn | Là gì |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Hướng dẫn từng bước cho AI agent (`CLAUDE.md` trỏ tới đây) |
| [`PROMPT.md`](PROMPT.md) | Prompt đầy đủ: luật sự thật, luật giữ chân, bảng nhịp, phong cách hình, chữ, tiếng, kiểm tra |
| `kit/` | Bộ dựng Three.js (Node, không trình duyệt), trộn tiếng, đọc lời |
| `tools/` | Tạo thư mục video, kiểm nhịp kịch bản, in bảng, tải model giọng |
| `examples/` | 2 ví dụ ở mức kịch bản: tủ lạnh, bồn rửa tắc vì mỡ. Tủ lạnh có thêm `scene.js` dựng chi tiết bằng `kit/web/parts.js` (`PROMPT.md` D.6) |
| `docs/samples/` | Ảnh dựng thử |
| `videos/` | Chỗ làm từng video trên máy bạn (không đưa lên Git) |

## Đã kiểm và chưa kiểm

- Đã dựng thử trên CPU (Linux cloud 4 nhân, Node 22, headless-gl SwiftShader, không trình duyệt), từ một bản clone sạch làm đúng các bước trên: ảnh tĩnh trùng 99 % điểm ảnh với ảnh mẫu, clip 3 giây trong 9 giây, cả video 95 s (có nhạc, chưa có giọng) bằng `build.sh` trong 6 đến 7 phút.
- Đã dựng ba video có giọng Việt trên Windows bằng Node và GPU, ghép H.264/AAC với FFmpeg. Trong Git Bash, kiểm tra bản Python được chọn có đủ gói trộn tiếng. Chưa kiểm trên macOS hoặc với bộ dựng trình duyệt sau lần đổi này.

## Ghi chú

- Phần mềm và font bên thứ ba (three.js, headless-gl, @napi-rs/canvas, Playwright, Be Vietnam Pro, VieNeu-TTS và model của nó) không nằm trong repo; chúng được tải về khi cài và theo giấy phép của từng dự án.
- Nhạc và tiếng động được tổng hợp bằng mã trong `kit/mix.py`, không dùng nhạc có bản quyền.
