# Dùng CreorKit trong sandbox

**Nếu đã có thư viện, font, tài sản 3D, kịch bản và các tệp lời đọc, dựng bằng Node và ghép MP4 không cần Internet.** Máy cần có Node.js 22+, Python 3.10+, Git và FFmpeg. Máy Windows chạy `build.sh` qua Git Bash. Kiểm tra Python trong shell đó có import được `numpy`, `soundfile` và `soxr`.

[Sao chép toàn bộ danh sách wildcard](sandbox-domains.txt) để cho phép HTTPS đi ra cổng 443. File gộp các tên miền cài đặt, tìm model, tải GLB, tải giọng và các nguồn tùy chọn. Mỗi dòng là một tên miền hoặc mẫu `*.`. Giữ riêng tên miền gốc vì mẫu con có thể không bao gồm tên miền gốc. Wildcard mở cả những tên miền con mà CreorKit không trực tiếp gọi. Nếu sandbox chỉ nhận tên miền cụ thể, dùng [danh sách không có wildcard](sandbox-domains-exact.txt) và chọn thêm từng nguồn tùy chọn ở cuối trang.

## Cài đặt và cập nhật

| Thao tác | URL hoặc tiền tố đường dẫn |
|---|---|
| Clone, pull, push qua Git HTTPS | `https://github.com/duykhiem/CreorKit.git` và đường dẫn con |
| Cài thư viện Node theo [package-lock.json](../kit/package-lock.json) | `https://registry.npmjs.org/` |
| Tệp nhị phân của [headless-gl](https://github.com/stackgl/headless-gl/releases) | `https://github.com/stackgl/headless-gl/releases/download/`, theo chuyển hướng đến `https://release-assets.githubusercontent.com/` hoặc `https://objects.githubusercontent.com/` |
| Cài gói Python từ [PyPI](https://docs.pypi.org/api/index-api/) | `https://pypi.org/simple/`, `https://files.pythonhosted.org/packages/` |

Quyền ghi Git, chạy tiến trình và dùng GPU do sandbox quản lý riêng. Danh sách trên giả định có bản nhị phân phù hợp và dùng registry công khai. Nếu môi trường dùng kho nội bộ, theo cấu hình của quản trị viên. Khi proxy hoặc quản trị viên chặn cài đặt hay tải xuống, dừng và báo đúng lệnh cùng lỗi theo [AGENTS.md](../AGENTS.md).

## Tìm và tải model miễn phí

| Thao tác trong [free3d.py](../tools/free3d.py) | URL |
|---|---|
| Tìm trên Poly Haven khi chưa có bộ nhớ đệm hoặc dùng `--refresh` | `https://api.polyhaven.com/assets?t=models` |
| Tải glTF và texture Poly Haven | `https://api.polyhaven.com/files/`, `https://dl.polyhaven.org/`, `https://dl.polyhaven.com/` |
| Tìm thêm với `--sketchfab` | `https://api.sketchfab.com/v3/search` cùng tham số truy vấn. Lệnh này cũng tra danh mục Poly Haven. |
| Tra UID và tải [Objaverse](objaverse.md) | `https://api.sketchfab.com/v3/models/` để đối chiếu CC0, `https://huggingface.co/datasets/allenai/objaverse/resolve/main/` cho chỉ mục, metadata và GLB |

Đối với Objaverse, mã chỉ chấp nhận chuyển hướng HTTPS tới `huggingface.co`, `cas-bridge.xethub.hf.co`, `us.aws.cdn.hf.co`, `cdn-lfs.huggingface.co` và `cdn-lfs.hf.co`. Cấu hình sandbox không thay đổi giới hạn này. Có thể tra dữ liệu sẵn có bằng `python explainer_3d/tools/free3d.py search "passenger train" --offline`. Lệnh `kenney` nhập ZIP tại máy, `import-sf` nhập GLB tại máy.

## Giọng Việt và kho Hugging Face

[setup_voice.py](../tools/setup_voice.py) dùng API tại `https://huggingface.co/api/models/` và hai kho [VieNeu-TTS-v3-Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) và [MOSS-Audio-Tokenizer-Nano-ONNX](https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX). VieNeu 3.8.7 cũng có thể kiểm tra tệp giọng bổ sung trên Hub khi khởi tạo, kể cả khi đã có ONNX. Kết xuất từ lời đọc WAV đã lưu không gọi VieNeu.

Mở các dòng từ `huggingface.co` đến hết `*.gcp.cdn.hf.co` trong [file tên miền](sandbox-domains.txt) khi tải giọng. [Hướng dẫn mạng của Hugging Face](https://huggingface.co/docs/hub/main/models-downloading#downloading-behind-a-proxy-or-firewall) liệt kê máy chủ Xet và CDN. Các mẫu riêng cho Xet và CDN hỗ trợ sandbox khớp wildcard một cấp. URL chuyển hướng có chữ ký tạm thời, nên cấu hình theo hostname và cho phép tham số truy vấn.

## Các nguồn tùy chọn đã có trong danh sách wildcard

- Duyệt trang model và tải thủ công tùy nguồn dùng `https://polyhaven.com/`, `https://sketchfab.com/`, `https://kenney.nl/`, `https://www.innerscene.com/` hoặc `https://raw.githubusercontent.com/`. Các nguồn nghiên cứu cho từng chủ đề phụ thuộc vào kịch bản.
- `--browser` với Chromium đã có cần kết nối nội bộ `http://127.0.0.1:<cổng động>/` theo [render-browser.mjs](../kit/render-browser.mjs). Bộ dựng Node mặc định không mở cổng này. Chỉ khi cài Chromium qua Playwright mới cần xét `https://cdn.playwright.dev/`, `https://playwright.download.prss.microsoft.com/` và đích chuyển hướng của bản cài tương ứng.
- Nếu máy tự biên dịch module native vì nền tảng thiếu bản dựng sẵn, công cụ biên dịch có thể cần header từ `https://nodejs.org/dist/`. Cài Node, Python, FFmpeg hoặc trình điều khiển hệ thống nằm ngoài phạm vi danh sách.
