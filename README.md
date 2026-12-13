# CreorKit

Bộ prompt và mã để AI (Claude Code, Codex hay AI khác) làm **video giải thích 3D cắt lớp (cutaway)** kiểu cel-shaded, dọc 9:16, lời đọc tiếng Việt, cho Reels, TikTok và Shorts. Mọi hình dựng bằng **Three.js** trong Chromium headless, từng khung một, rồi ghép bằng ffmpeg.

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
- Chưa kiểm: `--gpu` trên Windows và macOS, cách dựng bằng trình duyệt sau lần đổi này, dựng trọn một video có giọng đọc thật.

## Ghi chú

- Phần mềm và font bên thứ ba (three.js, headless-gl, @napi-rs/canvas, Playwright, Be Vietnam Pro, VieNeu-TTS và model của nó) không nằm trong repo; chúng được tải về khi cài và theo giấy phép của từng dự án.
- Nhạc và tiếng động được tổng hợp bằng mã trong `kit/mix.py`, không dùng nhạc có bản quyền.
