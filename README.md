# CreorKit

Bộ prompt và mã để AI (Claude Code, Codex hay AI khác) làm **video giải thích 3D cắt lớp (cutaway)** kiểu cel-shaded, dọc 9:16, lời đọc tiếng Việt, cho Reels, TikTok và Shorts. Mọi hình dựng bằng **Three.js** trong Chromium headless, từng khung một, rồi ghép bằng ffmpeg.

*A prompt and a Three.js toolkit that lets an AI agent turn a topic into a vertical, cel-shaded 3D cutaway explainer video with Vietnamese narration. Agents: start with [`AGENTS.md`](AGENTS.md).*

![4 khung dựng thử](docs/samples/4-anh-mau.png)

## Dùng với AI

Clone repo rồi nói với AI, ví dụ:

> Đọc AGENTS.md trong repo này rồi làm cho tôi một video 90 giây về ấm siêu tốc: vì sao nó tự ngắt khi nước sôi. Tên kênh của tôi là "…".

AI sẽ: hỏi tên kênh nếu chưa biết, tìm nguồn và viết bảng sự thật, viết kịch bản theo luật giữ chân người xem, dựng vật bằng Three.js, gửi 3 ảnh mẫu chờ bạn duyệt, rồi dựng ra MP4. Chi tiết ở [`AGENTS.md`](AGENTS.md) và [`PROMPT.md`](PROMPT.md).

Dùng AI chỉ chat (không chạy được lệnh): dán phần 0 (đã điền) và phần 1 đến 9 của `PROMPT.md`, bạn tự chạy phần dựng trên máy.

## Cần gì

| Thứ | Ghi chú |
|---|---|
| Node.js 20 trở lên, npm | `three`, `playwright-core`, font Be Vietnam Pro (qua `@fontsource`) cài bằng `npm install` trong `kit/` |
| Chromium | `npx playwright-core install chromium` (khoảng 150 MB), hoặc dùng Chrome có sẵn qua biến `CHROME_PATH` |
| ffmpeg | có trong PATH |
| Python 3.10 trở lên | `numpy`, `soundfile`, `soxr` để trộn tiếng |
| Giọng đọc (tuỳ chọn) | VieNeu-TTS v3 Turbo, giọng "Hải Đăng", chạy CPU. Cài theo `PROMPT.md` D.4 và `python3 tools/setup_voice.py` |
| Card đồ hoạ (tuỳ chọn) | Thêm `--gpu` / `GPU=1`. Không có card thì vẽ bằng CPU (SwiftShader), khoảng 0,25 s mỗi khung |

## Chạy thử nhanh (không cần giọng đọc)

```sh
git clone https://github.com/duykhiem/CreorKit.git && cd CreorKit
cd kit && npm install && npx playwright-core install chromium && cd ..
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
| `kit/` | Bộ dựng Three.js + Playwright, trộn tiếng, đọc lời |
| `tools/` | Tạo thư mục video, kiểm nhịp kịch bản, in bảng, tải model giọng |
| `examples/` | 2 ví dụ ở mức kịch bản: tủ lạnh, bồn rửa tắc vì mỡ |
| `docs/samples/` | Ảnh dựng thử |
| `videos/` | Chỗ làm từng video trên máy bạn (không đưa lên Git) |

## Đã kiểm và chưa kiểm

- Đã dựng thử trên CPU (Linux, Chromium headless, SwiftShader): ảnh tĩnh, một đoạn video ngắn, đúng màu và viền theo `PROMPT.md` phần 5.
- Chưa kiểm: chế độ `--gpu` trên Windows, dựng trọn một video có giọng đọc bằng bộ mã này trên Windows.

## Ghi chú

- Phần mềm và font bên thứ ba (three.js, Playwright, Be Vietnam Pro, VieNeu-TTS và model của nó) không nằm trong repo; chúng được tải về khi cài và theo giấy phép của từng dự án.
- Nhạc và tiếng động được tổng hợp bằng mã trong `kit/mix.py`, không dùng nhạc có bản quyền.
