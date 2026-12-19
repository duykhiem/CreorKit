# CreorKit: hướng dẫn cho AI agent

## Chọn quy trình trước khi làm

Với các nhân vật có quan hệ huyết thống trong `kids_mv`, ghi nhóm `families` trong `direction.json` theo [hướng dẫn tạo hình gia đình](docs/director/acting.md). Ưu tiên nét màu chung dễ nhận ra, đối chiếu với lời bài hát. Chọn tỉ lệ, trang trí, tính cách và cử chỉ riêng theo tuổi và vai. Xem ít nhất một khung có các thành viên cùng xuất hiện nếu câu chuyện cho phép.

Khi có nhạc và lời trong `kids_mv`, dùng [căn khẩu hình tự động](docs/kids-lyrics.md). Dự án nhập mới bật `music.lipSync`. Đọc `lip-sync.json`, nghe lại câu trong `reviewLines`, kiểm tra người hát ở câu gọi, tiếng lặp, câu không nêu tên và các lần chuyển vai. Chỉnh `singer` hoặc `vocal` trong direction.json khi cần. Nếu sửa một mốc ước lượng, lưu vào `music.lipSync.corrections`, giữ nguyên lời và mốc đã duyệt. Chạy lại timeline và `kids_qa.mjs --strict`. Với nhân vật tự vẽ dùng `lipAt(id,t)` theo giây tuyệt đối của bản thu. Không điều khiển miệng bằng sin, phách hay đồng hồ riêng của động tác.

Khi dàn cảnh `kids_mv`, xem [nhân vật vẽ theo dáng](docs/kids-cels.md), [kịch bản và sự kiện](docs/kids-story.md), [chuyển cảnh liên tục](docs/kids-world.md) và [chuyển động 60 fps](docs/kids-playback.md). Ưu tiên giữ dáng rõ, cỡ nhân vật phù hợp và một hành động dẫn mắt qua ranh giới câu hát. Khi người dùng yêu cầu ghép nhạc, dùng [music_mux.py](docs/kids-mux.md) sau khi dựng hình.

Với `kids_mv` chỉ dùng watermark tên kênh, không in tên trên áo, nhân vật hay bối cảnh. Đọc [nhân vật](docs/kids-character.md), [diễn hoạt](docs/kids-animation.md), [phân tích nhạc](docs/kids-music.md) và [căn lời](docs/kids-lyrics.md). Tôn trọng mốc và lời người dùng đã đặt, nghe kiểm tra nếu có nhạc. Các mốc tự động là đề xuất.

**Khi nhận nhạc Suno kèm lời gốc, làm trọn [quy trình Director](docs/director/README.md)**. Đọc bốn tài liệu kể chuyện, diễn xuất, dàn cảnh và kiểm duyệt trong đó. Dùng Python có librosa chạy `tools/new_video.py <slug> --mode kids_mv --channel "<tên đã xác nhận>" --audio "<bản thu>" --lyrics "<lời gốc>" --director`. Nếu lời dán trong chat, lưu nguyên văn thành TXT UTF-8. Giữ dấu tiếng Việt, thứ tự câu lặp và mốc người dùng đã đặt. Với dự án đã có direction.json, biên tập tại chỗ và giữ quyết định đã duyệt.

Đọc director-brief.json và đối chiếu bản thu. Trực tiếp viết ba ý tưởng nguyên bản, chấm theo cùng tiêu chí, tự chọn rồi biên tập direction.json theo ý nghĩa bài. Viết hành động, phản ứng, điểm dẫn mắt giữa hai câu và kết quả nhìn thấy được. Kiểm tra đoạn dạo, điệp khúc và nốt ngân. Đặt draft=false sau khi biên tập. Chạy lại music_timeline.py, kids_qa.mjs, đọc storyboard.md và báo cáo kiểm tra, xem hình rồi sửa trước khi gửi ba khung duyệt. Không dừng ở bản gợi ý từ khóa hoặc coi draft=false là người dùng đã duyệt.

- **MV thiếu nhi, hoạt hình 2D theo bài hát, nhạc Suno** dùng `kids_mv`. Đọc [quy trình MV](docs/kids-mv.md), [phong cách](docs/kids-style.md) và [mẫu](examples/kids-mv/song.json). Dùng Three.js trong kit, khung ngang 16:9, `song.json`, không TTS, ghép nhạc khi người dùng yêu cầu, giao bản hình im lặng nếu họ tự ghép. Không áp dụng các bước thuyết minh, tìm model kỹ thuật, cắt lớp và phối nhạc của chế độ giải thích cho MV.
- **Làm video thực tế** phải hỏi tên kênh nếu chưa biết và chờ. Với MV, lập phân cảnh theo bản nhạc, dựng ba ảnh mở đầu, cận biểu cảm, hành động rồi chờ duyệt trước khi dựng toàn bài. Tạo nhân vật và cảnh nguyên bản, chỉ dùng tài nguyên miễn phí được phép. Giữ các quy tắc riêng tư, không đăng, không commit, dừng khi cài/tải bị chặn và báo đúng phần đã kiểm.
- **Nghiên cứu hoặc bảo trì kit** không cần tên kênh. Dùng dữ liệu kiểm thử riêng. Không tự tạo MV hoàn chỉnh cho người dùng.
- **Video giải thích 3D** dùng quy trình còn lại bên dưới.

Bạn là AI (Claude Code, Codex hay agent khác) vừa clone repo này. Người dùng sẽ đưa cho bạn một chủ đề (một đồ vật, một hiện tượng hay một vấn đề đời thường). Việc của bạn là làm ra **một video dọc 1080×1920, 30 fps, kiểu 3D cel-shaded cắt lớp (cutaway), lời đọc tiếng Việt**, bằng đúng bộ mã trong repo này.

*English summary: clone, read `PROMPT.md`, make `videos/<slug>/` with `tools/new_video.py`, research facts with sources, write `script.json`, model the object in `scene.js` with Three.js, render 3 stills for approval, then `kit/build.sh`. Ask for the channel name first if you don't know it. Details below are in Vietnamese; commands are the same in any language.*

## Đọc trước

1. `PROMPT.md`: toàn bộ luật. Phần 0 (phiếu chủ đề), 1 đến 4 (kịch bản, sự thật, giữ chân người xem, nhịp), 5 đến 7 (phong cách hình, chữ, tiếng: **cố định, không đổi**), 8 (không sao chép), 9 (tự kiểm tra), 10 (các bước có shell), D (bộ mã Three.js).
2. `examples/tu-lanh/` và `examples/bon-rua-tac-mo/`: hai bản làm mẫu hoàn chỉnh (FACTS, kịch bản, bảng nhịp, `script.json`).
3. `docs/samples/`: ảnh dựng thử, để biết hình đúng phong cách trông thế nào.

## Luật không được bỏ

- **Tên kênh:** nếu người dùng chưa cho biết tên kênh (trong tin nhắn, phiếu phần 0, hay ghi nhớ của bạn), **hỏi tên kênh trước khi làm bất cứ việc gì khác** và chờ trả lời. Tên đó in thẳng lên bề mặt vật chính, **ở chỗ dễ thấy, đủ to để đọc ở cảnh trung, hơi mờ, không thẻ nền** (`PROMPT.md` 5.8), qua trường `"channel"` trong `script.json`. Ngoài ra `overlay.js` tự vẽ thêm một dòng watermark tên kênh chữ trắng mờ ở giữa phía dưới khung, từ đầu tới cuối video (5.9). Không đoán, không dùng tên kênh nào khác.
- **Sự thật có nguồn:** mọi con số, kỷ lục, hậu quả phải có nguồn trong `FACTS.md` (phần 2). Không đủ nguồn thì bỏ ý đó.
- **Chỉ dùng Three.js và `kit/`.** Không viết bộ dựng mới, không đổi sang Blender hay 2D. Với mỗi video chỉ sửa file trong `videos/<slug>/` (`script.json`, `scene.js`, `FACTS.md`…). Không sửa `kit/web/toon.js`, `kit/web/parts.js`, `kit/web/overlay.js` cho riêng một video; nếu cả bộ cần thêm thành phần, sửa chung và ghi vào `PROMPT.md` phần 6.
- **3 ảnh mẫu trước:** xuất khung 0, một cận cảnh, một cảnh cắt lớp, gửi người dùng duyệt, chờ đồng ý rồi mới dựng cả video.
- **Nói đúng điều đã làm:** không nói đã dựng, đã nghe, đã kiểm hình khi chưa chạy. Báo rõ cái gì chưa kiểm được.
- **Không đăng, không gửi file ra ngoài, không commit hay push** video, giọng đọc, model hay kịch bản của người dùng vào repo này trừ khi người dùng bảo. `videos/` đã nằm trong `.gitignore`.
- **Không chép** logo, tên kênh, watermark, nhạc, hình, cảnh quay hay kịch bản của kênh khác; không nhãn hiệu hãng trên vật (phần 8).
- **Chỉ dùng tài nguyên miễn phí.** Không dùng dịch vụ trả phí, tín dụng dùng thử của API tính phí hoặc mua model. Ưu tiên tìm model miễn phí có sẵn, chi tiết và đúng vật thật trước khi tự dựng. Khi cài phần mềm hoặc tải model miễn phí, hỏi trước nếu môi trường yêu cầu.
- **Bước cài bị chặn thì dừng và báo.** Nếu bộ kiểm tra an toàn của bạn, proxy hay quản trị máy từ chối một lệnh cài hay tải, dừng lại và báo người dùng đúng lệnh bị chặn kèm thông báo lỗi. Không thử đường khác để lấy cùng thứ đó: không đổi nguồn tải, không đổi hay bỏ biến môi trường (ví dụ `PLAYWRIGHT_*`), không cài trình duyệt bằng apt hay cách khác, không chép file chạy vào repo.

## Các bước

Chạy ở gốc repo trừ khi ghi khác. Trên Windows dùng `py -3` thay `python3` nếu cần, và chạy `build.sh` trong Git Bash.

### 0. Kiểm máy và cài (một lần cho mỗi máy)

```sh
node -v            # cần 22 trở lên
ffmpeg -version    # cần có trong PATH
python3 --version  # 3.10 trở lên
cd kit && npm install && cd ..   # three, gl (WebGL 2 không cần trình duyệt), @napi-rs/canvas, font
pip install numpy soundfile soxr
```

Bộ dựng mặc định (`kit/render.mjs`) chạy Three.js thẳng trong Node, **không cần tải Chromium** và không cần đổi biến môi trường nào. Trên máy không có card nó vẽ bằng CPU (SwiftShader).

Giọng đọc (tuỳ chọn nhưng nên có): xem `PROMPT.md` D.4, rồi `python3 tools/setup_voice.py`. Nếu không tải được model, vẫn dựng được bản nháp không lời (thời gian ước lượng 4,5 tiếng/giây) và báo người dùng.

Cách dựng bằng Chromium (`render.mjs --browser`) chỉ là tuỳ chọn cho máy đã có hoặc đã cho phép Chromium (ví dụ máy Windows của người dùng với `--browser --gpu`). Không cần nó để làm video. Nếu máy đặt `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` hay `PLAYWRIGHT_DOWNLOAD_HOST`, đó là chủ máy chặn trình duyệt: dùng cách mặc định, không gỡ hai biến đó.

### 1. Nhận chủ đề

Điền phiếu phần 0 của `PROMPT.md` từ lời người dùng: chủ đề, câu hỏi lõi, độ dài (mặc định 90 s), bối cảnh, **tên kênh**. Thiếu tên kênh thì hỏi ngay (xem trên). Các ô khác thiếu thì tự chọn mặc định hợp lý và nói rõ đã chọn gì.

### 2. Tạo thư mục video

```sh
python3 tools/new_video.py <slug> --channel "Tên Kênh"     # slug: không dấu, nối bằng gạch, vd. am-sieu-toc
cd videos/<slug>
```

Từ đây mọi lệnh chạy trong `videos/<slug>/`; bộ mã ở `../../kit`, công cụ ở `../../tools`.

### 3. Sự thật và kịch bản (`PROMPT.md` phần 1 đến 4, mẫu ở `examples/`)

- Tìm nguồn trên web, viết `FACTS.md` (mẫu 2.2).
- 3 phương án góc kể và tiêu đề, chọn 1.
- Viết `script.json` theo mẫu 10.2 (có `"channel"`).
- `python3 ../../tools/estimate.py script.json` và sửa tới khi mọi luật đạt, độ dài lệch không quá 10 %.
- `python3 ../../tools/tables.py script.json` in bảng kịch bản để gửi người dùng nếu họ muốn duyệt nội dung trước.

### 4. Giọng đọc và dòng thời gian

```sh
python3 ../../kit/tts_vieneu.py script.json voice          # voice/L01.wav… và voice/dur.json
python3 ../../tools/estimate.py script.json --dur voice/dur.json
python3 ../../kit/timeline.py                              # timeline.json
```

Không có giọng đọc thì `timeline.py` tự ước lượng; ghi rõ trong báo cáo đó là bản nháp.

### 5. Dựng vật trong `scene.js` (`PROMPT.md` D.3 và D.6, phong cách phần 5)

**Luôn tìm bằng tiếng Anh.** Tự dịch chủ đề trước khi tra. Dùng tên phổ thông, tên kỹ thuật hoặc khoa học, biến thể chính tả và từ đồng nghĩa đúng nghĩa. Xem dòng `English search`, bổ sung tên còn thiếu bằng `--alias` cho cả các chủ đề chưa có trong từ điển. Giữ các đặc điểm phân biệt như loại cửa, đời máy, loài, trạng thái. Tìm riêng vật hoàn chỉnh và từng bộ phận. Kiểm tra kết quả chỉ khớp thẻ trước khi coi là đúng đối tượng.

Đọc [quy trình tìm model miễn phí](docs/free3d.md). Từ gốc repo, chạy `python tools/free3d.py search "từ khóa tiếng Anh"` cho vật chính và từng cụm khó. Tìm thêm với `--sketchfab` khi cần, chỉ gửi từ khóa chung. Kiểm tra model đã lưu, Poly Haven và các gói Kenney. Chọn theo ảnh thật, đúng loại và trạng thái, tỉ lệ, cấu tạo, chất liệu, điểm nối và góc cận. Xem các ảnh `preview` trước khi `select`. Với tài sản đã chọn, ghi nguồn, tác giả, giấy phép và lý do vào FACTS.md. Khi không tìm được model đủ tốt, ghi rõ phần phải dựng thêm. Không tự thay vật chính bằng khối thô.

Đọc [hướng dẫn dựng model](docs/modeling.md) trước khi viết cảnh cho bất kỳ chủ đề nào. Chọn góc tham chiếu, tỉ lệ và điểm nối, ghi rõ nguồn và phần ước lượng trong FACTS.md. Thay thiết bị giả của template và bỏ `placeholder:true` sau khi thay. Chọn bối cảnh phù hợp. Với đối tượng phức tạp, ưu tiên GLB có quyền sử dụng hoặc dựng theo tiết diện và bề mặt thực. Kiểm tra đường bao ở góc toàn và chi tiết nhận dạng ở góc cận. Đặt `finish` theo vật liệu, thêm `ANCHORS` cho nhãn, dòng chảy bằng `flowPoints`, tên kênh bằng `nameplate` (5.8).

Rồi làm vật cho đẹp bằng `M` (`kit/web/parts.js`, `PROMPT.md` D.6); ví dụ đầy đủ là `examples/tu-lanh/scene.js`:
- `rbox` bo cạnh thay `box` cho mọi khối nhìn thấy (trừ sàn, tường); `pipe` uốn cong thay ống gấp vuông.
- Mỗi chỗ ráp thật là một mảnh riêng có viền: khe cửa, gioăng (`gasket`), bản lề, tay nắm (`barHandle`), chân, ốc. Đó là nguồn đường mực bên trong vật.
- Mỗi bộ phận có nhãn có 1 đến 3 chi tiết riêng (`fins`, `vent`, `helix`, `knob`…); bộ phận không được nói tới để đơn giản.
- Mỗi vật đứng trên sàn hay mặt bàn có `contactShadow` ngay dưới (bóng mờ nhẹ, 5.2).
- Dùng mặt cắt có bề dày hoặc tách cụm theo khớp. Giữ mép vỏ để người xem định hướng. Chỉ làm mờ lớp che khuất trong chuyển cảnh. Dùng `layeredWall` khi vách thật có nhiều lớp.
- Không chữ hay logo của hãng; tem chỉ có vạch màu (`ratingPlate`).
- Kiểm: `DETAIL=0 node ../../kit/render.mjs still 20 thô.png` đặt cạnh ảnh thường cùng giây, rồi chấm danh sách kiểm ở D.6. Ghi `ms/frame` của một clip 3 giây; trên 1 s mỗi khung thì giảm chi tiết.

### 6. Kiểm và ảnh mẫu

```sh
node ../../kit/render.mjs check                 # bộ vẽ WebGL, font, tên kênh (thêm --gpu nếu có card)
node ../../kit/render.mjs still 0 khung-0.png
node ../../kit/render.mjs still 20 khung-20.png  # chọn giây có cận cảnh và giây có cảnh cắt lớp
```

Tự xem ảnh theo `PROMPT.md` D.3 bước 10 và 9.3, sửa `scene.js`, rồi gửi 3 ảnh cho người dùng. **Chờ đồng ý.**

### 7. Dựng cả video

```sh
sh ../../kit/build.sh ten-video.mp4              # GPU=1 sh ../../kit/build.sh … nếu có card; JOBS=n đổi số tiến trình
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration ten-video.mp4
```

Trên CPU (không card) cảnh mẫu khoảng 0,1 đến 0,15 s mỗi khung, video 95 s mất 6 đến 7 phút trên máy 4 nhân; một vật chi tiết như tủ lạnh mẫu chậm hơn khoảng 3 lần (0,6 đến 0,7 s mỗi khung, khoảng 30 phút). Một tiến trình đã dùng nhiều nhân, nên `JOBS` lớn hơn thường không nhanh hơn.

### 8. Kiểm tra và giao

Chấm `PROMPT.md` phần 9 (9.1 giữ chân, 9.2 sự thật, 9.3 hình, chữ, tiếng, file). Giao cho người dùng: file MP4, `FACTS.md`, chữ ảnh bìa và chữ đăng bài (1.1 mục 8), và danh sách mục chưa kiểm được. Không tự đăng.

## Khi bạn chỉ chat, không chạy được lệnh

Làm phần 0 đến 9 của `PROMPT.md` và `script.json`, có thể viết nháp `scene.js` theo D.3, rồi nói rõ người dùng cần tự chạy bước 4 đến 7 trên máy họ.

## Cấu trúc repo

| Đường dẫn | Là gì |
|---|---|
| `PROMPT.md` | Prompt và toàn bộ luật (tiếng Việt) |
| `kit/` | Bộ dựng: `render.mjs` (Node + headless-gl, không trình duyệt), `render-browser.mjs` (tuỳ chọn, Playwright + Chromium), `build.sh`, `web/` (Three.js: `toon.js`, `parts.js`, `camera.js`, `overlay.js`; `main.js` và `index.html` chỉ cho cách dùng trình duyệt), `scene_template.js`, `timeline.py`, `mix.py`, `tts_vieneu.py` |
| `tools/` | `new_video.py` (tạo thư mục video), `estimate.py` (kiểm nhịp), `tables.py` (in bảng), `setup_voice.py` (tải model giọng) |
| `examples/` | 2 ví dụ hoàn chỉnh ở mức kịch bản; `tu-lanh/` có thêm `scene.js` dựng chi tiết |
| `docs/samples/` | Ảnh dựng thử bằng `kit/` |
| `videos/` | Chỗ làm việc của từng video, không đưa lên Git |
| `models/` | Model giọng đọc và thư viện `free3d/` cục bộ, không đưa lên Git |
