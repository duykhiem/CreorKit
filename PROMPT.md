# Prompt dùng chung: video giải thích 3D cel-shaded, dọc 9:16, lời đọc tiếng Việt, giữ chân người xem

Phiên bản 1.8, 13/12/2026 (1.8: model chi tiết hơn bằng `kit/web/parts.js`, D.6, bóng tiếp xúc nhẹ, 5.2, tên kênh nhỏ và mờ không thẻ nền, 5.8; 1.7: dựng hình bằng Node, không cần trình duyệt; 1.2: sửa sau 2 lần thử, xem cuối mỗi file ví dụ; 1.3: thêm phần D về bộ mã `kit/`; 1.4: dựng 3D chỉ bằng Three.js; 1.5: in tên kênh lên bề mặt vật chính, AI hỏi tên kênh nếu chưa biết, đã dựng thử ảnh mẫu; 1.6: đóng gói thành repo CreorKit, mỗi video một thư mục `videos/<slug>/`, thêm `tools/new_video.py` và `tools/setup_voice.py`). Khuôn dùng cho **mọi đồ vật, hiện tượng hay vấn đề đời thường**, có cách giữ chân người xem (hài hước, bất ngờ, giật gân mà đúng, câu đố). Đã thử trên 2 chủ đề: `examples/tu-lanh/` (đồ vật) và `examples/bon-rua-tac-mo/` (vấn đề đời thường). Công cụ kiểm nhịp: `tools/estimate.py`. Mã dựng 3D bằng Three.js, chữ trên hình và tiếng: thư mục `kit/` (phần D). AI có shell đọc `AGENTS.md` ở gốc repo trước.

## Cách dùng

Đây là quy trình cho video giải thích. Khi làm hoạt hình theo bài hát, chuyển sang [quy trình kids_mv](docs/kids-mv.md) và [hướng dẫn hình ảnh](docs/kids-style.md). Các mặc định video dọc, lời đọc và cảnh cắt lớp bên dưới chỉ dành cho chế độ giải thích.

| Bạn dùng ở đâu | Dán phần nào | Kết quả nhận về |
|---|---|---|
| Một AI bất kỳ (ChatGPT, Gemini, Claude trên web…) không chạy được lệnh | Phần 0 (đã điền) + phần 1 đến 9 | Bảng sự thật có nguồn, tiêu đề, kịch bản, `script.json`, bảng nhịp, danh sách cảnh, chữ trên hình, tiếng động, tự kiểm tra. Bạn tự dựng hình bằng `kit/` (Three.js) trên máy mình (phần D). |
| AI chạy được lệnh (Claude Code, Codex…) đã clone repo CreorKit | Cả file, theo `AGENTS.md` | Như trên, rồi đọc lời, dựng 3 ảnh mẫu chờ duyệt, render, trộn tiếng, xuất MP4 (phần D và 10). |

- Chỉ điền **phần 0**. Giữ nguyên phần 5 đến 7 (hình, chữ, tiếng) để mọi video trông như cùng một bộ.
- Câu nào trong file có ký hiệu `{{…}}` là chỗ điền.
- Phần 3 và 4 là "luật giữ chân". AI phải tuân theo, và phải tự chấm theo danh sách ở phần 9 trước khi giao.

## D. Dựng hình 3D bằng Three.js: công cụ và quy trình

Prompt này **không tự dựng hình**. AI viết kịch bản và các bảng. Hình 3D dựng bằng **Three.js**, chạy thẳng trong Node.js qua thư viện `gl` (headless-gl: WebGL 2 không cần trình duyệt, không cần màn hình). Trên Linux không có card nó vẽ bằng CPU (SwiftShader, đi kèm gói npm). Mỗi khung được vẽ ở đúng giây t = khung / 30, rồi đưa thẳng vào ffmpeg. Toàn bộ mã nằm trong thư mục **`kit/`** của repo này. AI khác chỉ cần clone repo; thiếu `kit/` thì nó chỉ làm được phần chữ.

> **Đã dựng thử (13/12/2026), trên CPU, không có trình duyệt.** Node 22, `gl` 10.0.0-rc.2 (SwiftShader), three 0.187.0, cảnh mẫu `kit/scene_template.js` với kịch bản tủ lạnh và tên kênh thử. Kết quả: ảnh 1080×1920 trùng 99 % điểm ảnh với ảnh mẫu cũ dựng bằng Chromium (`docs/samples/khung-0.png`; phần khác chỉ ở mép chữ), đúng màu hex, viền mực #292B36 khoảng 3 px, font Be Vietnam Pro có dấu đủ, tên kênh in trên bảng điều khiển. Tốc độ trên máy cloud 4 nhân: 0,09 đến 0,15 s mỗi khung cho một tiến trình (clip 3 giây đầu mất 9 giây). Cả video 95 s (2 854 khung, có trộn nhạc và tiếng động, chưa có giọng) mất 7 phút với `JOBS=1` và 6 phút với `JOBS=2`; thêm tiến trình nữa không nhanh hơn vì một tiến trình đã dùng nhiều nhân. Chưa thử: `--gpu` trên Windows (Direct3D 11) và macOS, ghép giọng đọc thật. Lần đầu dùng với vật mới vẫn phải xuất 3 ảnh mẫu (bước 5 ở D.2) và so với phần 5.

### D.1 Mỗi cách dùng làm được tới đâu

| Bạn có gì | Làm được | Không làm được |
|---|---|---|
| AI chỉ chat (ChatGPT, Gemini, Claude trên web không có công cụ) | Phần 0 đến 9: FACTS.md, kịch bản, `script.json`, bảng nhịp, danh sách cảnh, chữ trên hình, tiếng động. Có thể viết thử `scene.js` cho vật mới theo D.3. | Không đọc lời, không dựng hình, không xuất MP4. Mã nó viết chưa ai chạy, bạn phải chạy trên máy mình. |
| Máy có Node.js 22 trở lên, ffmpeg, Python 3 (kể cả máy cloud chặn tải trình duyệt) | Toàn bộ, bằng `kit/`. Không cần Chromium. | Không có card đồ hoạ thì vẽ bằng CPU (SwiftShader): 0,09 đến 0,15 s mỗi khung trên máy cloud 4 nhân. |
| Máy Windows có card NVIDIA (ví dụ GTX 1070 Ti) | Toàn bộ, thêm `--gpu` để vẽ bằng card qua Direct3D 11. | Chưa thử trên Windows. `build.sh` cần Git Bash. |

### D.2 Quy trình

Mỗi video một thư mục `videos/<slug>/`, tạo bằng `python3 tools/new_video.py <slug>` ở gốc repo: trong đó có `script.json`, `scene.js` (chép từ `kit/scene_template.js`) và thư mục `voice/`. Chạy mọi lệnh từ thư mục video; `kit/` nằm ở `../../kit` (đã `npm install`, xem D.4). Trên Windows dùng `py -3` thay cho `python3` nếu cần.

| Bước | Lệnh | Ra cái gì |
|---|---|---|
| 1. Đọc lời | `python3 ../../kit/tts_vieneu.py script.json voice` | `voice/L01.wav`… và `voice/dur.json` (độ dài thật từng câu) |
| 2. Dòng thời gian | `python3 ../../kit/timeline.py` | `timeline.json`: giây bắt đầu, kết thúc từng câu, giờ từng tiếng cho phụ đề karaoke. Chưa có `voice/dur.json` thì nó ước lượng 4,5 tiếng/giây để dựng thử. |
| 3. Cảnh 3D | sửa `scene.js` (đã chép sẵn từ `kit/scene_template.js`), thay phần `OBJECT` (D.3) | Căn phòng, vật, dòng chảy, các góc máy |
| 4. Kiểm máy | `node ../../kit/render.mjs check` (thêm `--gpu` nếu dùng card) | In tên bộ vẽ WebGL, font đã nạp chưa, số câu, độ dài |
| 5. Ảnh mẫu | `node ../../kit/render.mjs still 0 khung0.png`, thêm một cận cảnh và một cảnh cắt lớp, ví dụ `still 20 khung1.png` | 3 ảnh PNG gửi duyệt trước khi dựng cả video |
| 6. Dựng, trộn, ghép | `sh ../../kit/build.sh ten-video.mp4` (card đồ hoạ: `GPU=1 sh ../../kit/build.sh ten-video.mp4`) | Dựng hình bằng Node (mặc định 2 tiến trình, đổi bằng `JOBS=n`), ghép, trộn nhạc và tiếng động (`kit/mix.py`), xuất MP4 |

Các file trong `kit/`:

| File | Việc |
|---|---|
| `render.mjs` | Bộ dựng mặc định, không cần trình duyệt. Tạo WebGL 2 bằng `gl` (headless-gl), vẽ 3D vào render target MSAA 4×, đọc điểm ảnh, rồi vẽ chữ bằng `@napi-rs/canvas` với cùng `web/overlay.js` và cùng file font. Đẩy khung vào ffmpeg (H.264, CRF 18, yuv420p). Lệnh: `check`, `still <giây> <file.png>`, `video <file.mp4> [khung đầu] [khung cuối]`; cờ `--gpu`, `--cpu`, `--backend=…`, `--browser`. |
| `web/index.html` | Chỉ cho cách dựng bằng trình duyệt (`--browser`). Trang 1080×1920, nạp font và three từ `kit/node_modules` qua import map, không dùng CDN. |
| `web/main.js` | Chỉ cho cách dựng bằng trình duyệt; `render.mjs` làm đúng các bước này trong Node. Tạo `WebGLRenderer` (MSAA, giữ nguyên mã hex vì tắt `ColorManagement` và xuất `LinearSRGBColorSpace`). Gọi `scene.js`, đặt máy quay, vẽ 3D, rồi vẽ chữ lên cùng một canvas. Mở hàm `window.renderFrame(t)` trả về PNG của khung ở giây t. Không có đồng hồ, không có vòng lặp hoạt hình, nên chạy lại bao nhiêu lần cũng ra đúng các khung đó. |
| `web/toon.js` | Vật liệu tô 2 tông (5.2) và viền mực kiểu inverted hull, đẩy ra theo pixel màn hình nên dày đều dù gần hay xa (5.3). Các hàm dựng khối: `part`, `box`, `lathe`, `tube`, `drops`, `flowPoints`, `setAlpha`, `nameplate`, `printed` (chữ hay hình in phẳng lên bề mặt). Khi một bộ phận trong suốt, viền của nó chỉ vẽ ở mép ngoài (dùng stencil), nên lòng vật phía sau không bị phủ xám. |
| `web/parts.js` | Bộ chi tiết cho vật đẹp hơn (D.6): hộp bo cạnh, tấm có lỗ, ống uốn cong ở góc, ống ruột gà, dây, lá tản nhiệt, khe gió, ốc, gioăng, tay nắm, núm, chân, bản lề, tem, vách 3 lớp khi cắt. Trong `scene.js` gọi qua `M`. Đặt `DETAIL=0` khi chạy `render.mjs` để mọi hàm trả về khối thô (so trước/sau, hoặc dựng nháp). |
| `web/camera.js` | Gán cảnh toàn, trung, cận hoặc thấp cho từng câu, đẩy máy chậm 8% và xoay nhẹ trong câu, cắt thẳng khi đổi cảnh. Câu cuối về đúng góc khung đầu để video lặp liền. |
| `web/overlay.js` | Vẽ chữ bằng Canvas 2D (trong Node hay trong trang đều được): tiêu đề, phụ đề karaoke, nhãn neo vào điểm 3D, thẻ mục, ô số, thẻ câu đố, đếm ngược, thẻ ngộ nhận kèm tem, ô "?", dải nguồn, watermark tên kênh (5.9). Đọc trường `onscreen` của từng câu, nên đổi chữ chỉ cần sửa `script.json`. |
| `scene_template.js` | Cảnh mẫu chạy được ngay với bất kỳ `script.json` nào: căn bếp và một thiết bị giả có các điểm neo `vo`, `bom`, `nong`, `van`, `ong`, `bang-dieu-khien`. Vật thật nên dựng theo D.6; ví dụ đầy đủ là `examples/tu-lanh/scene.js`. `tools/new_video.py --from examples/<ví dụ>/script.json` tự chép `scene.js` của ví dụ đó nếu có. |
| `render-browser.mjs` | Cách dựng phụ, tuỳ chọn: mở một máy chủ tĩnh trên 127.0.0.1, mở Chromium bằng playwright-core, gọi `renderFrame` cho từng khung. Gọi qua `render.mjs --browser`, thêm `--gpu` hoặc `--headed`. Chỉ dùng trên máy đã cho phép có Chromium. |
| `build.sh` | Chia video theo khung thành `JOBS` đoạn (mặc định 2), dựng song song, ghép, trộn tiếng, ghép tiếng AAC 192 kbps. Tự tìm `kit/` theo đường dẫn của chính nó. |
| `timeline.py`, `mix.py`, `tts_vieneu.py` | Python, chỉ lo thời gian, nhạc và tiếng động (7.2), giọng đọc (7.1). Không vẽ gì. |

### D.3 Dựng một vật mới bằng khối có sẵn của Three.js

Mở `videos/<slug>/scene.js`, giữ phần `ROOM` (căn phòng dùng chung cả bộ), thay phần `OBJECT`. Các bước dưới đây cho ra một vật đúng phong cách nhưng còn thô; làm tiếp theo D.6 để vật có độ chi tiết như ví dụ tủ lạnh.

1. **Liệt kê bộ phận** cần nhìn thấy theo kịch bản. Mỗi bộ phận ghi kích thước thật bằng mét, lấy từ FACTS.md hoặc ghi rõ "ước chừng". Gốc toạ độ ở giữa chân vật trên sàn, trục Y hướng lên, tường sau ở z ≈ −1,25.
2. **Chọn hình theo vật thật** theo [docs/modeling.md](docs/modeling.md). Với chi tiết phức tạp, dùng GLB có nguồn hoặc các bề mặt theo tiết diện. Các khối dưới đây là thành phần để ghép. Chọn vật liệu bằng `part(hình, màu, {outline, alpha, mat, emis, finish})`.
   - `box(x0, x1, y0, y1, z0, z1, màu, tuỳ chọn)` cho vỏ, khoang, bảng mạch (`BoxGeometry` dùng chung).
   - `part(new THREE.CylinderGeometry(1, 1, 1, 36), …)` rồi đặt `scale` cho mô tơ, bơm, ống thẳng, nút bấm.
   - Dùng cầu cho vật thực sự hình cầu. Với quả, lá, vải hay phần mềm, dựng tiết diện khác nhau bằng `M.loft`, mặt cong bằng `M.surface` hoặc dùng GLB.
   - `lathe([[bán kính, độ cao], …], màu, tuỳ chọn)` cho vật tròn xoay: nồi, cốc, bình, chậu, cánh quạt dạng chén (`LatheGeometry`).
   - `tube([[x, y, z], …], bán kính, màu, tuỳ chọn, gấp)` cho ống, dây. `gấp = true` cho ống gấp khúc vuông góc, `false` cho ống cong mềm (`TubeGeometry`).
   - `part(new THREE.CapsuleGeometry(…), …)` cho viên, thanh bo tròn; `part(new THREE.ExtrudeGeometry(shape, {depth}), …)` cho tấm có hình dạng riêng (bánh răng phẳng, lá, khung).
   - Xoay, đặt, co giãn bằng `position`, `rotation`, `scale` của mesh. Muốn vật xoay quanh trục của chính nó sau khi đã nằm ngang, đặt `rotation.order = 'ZYX'` như cái bơm trong mẫu.
3. **Tô màu theo vai trò** ở bảng 5.4, không theo tên vật. Bộ phận nóng thêm `emis`, rồi đổi bằng `userData.setEmis([r, g, b])` theo giây. `mat` là hoa văn: 1 gạch men, 2 lưới, 3 ván sàn, 4 sọc.
4. **Viền**: `OL.body` 2,6 cho thân lớn, ra 3,5 px. `OL.part` 2,2 cho bộ phận, ra 3,0 px. `OL.fine` 1,3 cho lưới, giọt, nút nhỏ, ra 1,8 px. Sàn và tường đặt `outline: 0`.
5. **Vỏ ngoài** tách thành mặt che và phần giữ lại. Mẫu tách mặt trước ở nhịp `kham-pha` và lắp lại ở câu cuối. Chọn đúng hướng tháo hoặc mặt phẳng cắt của chủ đề.
6. **Điểm neo**: thêm vào `ANCHORS` mỗi bộ phận có nhãn, đúng tên mà `script.json` dùng ở `"anchor"`. Nhãn tự chiếu điểm 3D lên màn hình theo máy quay.
7. **Dòng chảy**: viết đường đi thành danh sách điểm 3D đi đúng theo ống đã vẽ, rồi trong `update(t)` gọi `water.userData.set(flowPoints(điểm, t), bán_kính)`. Bật tắt theo câu bằng `"state": {"flow": 1}`. Các trạng thái khác (`hot`, `spin`, hay tên mới) đọc bằng `keyed('tên', t)`, đổi mượt trong 0,6 s.
8. **Góc máy**: đặt `"shot": "close"` (hoặc `wide`, `medium`, `low`) ở câu cần. Muốn góc riêng thì thêm vào `SHOTS` một bộ `{eye, target, fov}`, góc nhìn dọc 32° đến 42°.
9. **Tên kênh** (5.8): `const logo = add(nameplate(TL.channel, 0.34, { surface: P.panel, maxHeight: 0.07 }))`, rồi đặt `logo.position` cách mặt bề mặt 1,5 mm, ở giữa hoặc phần trên giữa của mặt, và xoay `logo.rotation` cho hướng ra cùng mặt đó (mặc định quay về +Z). Đặt lên bộ phận không trong suốt. Không thêm thẻ nền: chữ in thẳng, hơi mờ. Chỉnh `maxHeight` theo cỡ vật cho đạt cỡ chữ ở 5.8 (vật nhỏ như ấm, cốc thì khoảng 2 cm).
10. Xuất ảnh mẫu và xem: tên kênh có đọc được không, vật có che bộ phận đang nói không, nhãn có nằm ngoài vùng phụ đề không, viền có đứt hay đen đặc không. Viền đứt ở góc vuông là bình thường với hộp; viền đen đặc phủ cả vật nghĩa là pháp tuyến bị ngược.

### D.6 Làm model chi tiết và đẹp

Tra cứu bằng tiếng Anh với các tên đồng nghĩa, thuật ngữ chuyên ngành, tên khoa học và cách viết khác. Tự bổ sung từ khóa qua `--alias` nếu từ điển chưa bao quát chủ đề. Phân biệt mẫu toàn vật, từng bộ phận và kết quả chỉ khớp thẻ.

Đọc [quy trình dựng model và kiểm tra góc cận](docs/modeling.md). Đối chiếu đường bao, tỉ lệ, mặt cắt, khớp, chất liệu với nguồn trước khi thêm nhãn. Cảnh mẫu có [máy giặt](examples/may-giat/scene.js) và [vật hữu cơ dùng GLB](examples/qua-le/scene.js).

Vật dựng bằng hộp vuông và ống gấp góc vuông đọc được, nhưng trông như mô hình khối. Phần này nói cái gì làm hình cel-shaded trông "dày" và cách làm bằng `kit/web/parts.js`. Ví dụ đầy đủ: `examples/tu-lanh/scene.js`, ảnh so sánh `docs/samples/tu-lanh-truoc-sau.jpg` và `docs/samples/mau-cu-va-moi.jpg`.

**Vì sao vật trông đẹp hơn (đọc ngày 13/12/2026, nguồn ở phần 11):**
- **Mép bo tròn bắt sáng.** Với tô 2 tông, cạnh vuông chỉ là chỗ đổi màu gắt; cạnh bo 3 đến 18 mm tạo một dải sáng mảnh dọc mép, nên vật đọc như đồ thật có độ dày.
- **Đường mực bên trong vật đến từ các mảnh rời.** Viền inverted hull chỉ vẽ đường bao. Muốn có đường mực chia cửa, gioăng, khe, ốc, thì các thứ đó phải là mảnh riêng có viền riêng. Viền hậu kỳ theo pháp tuyến và độ sâu bắt được nếp gấp, nhưng cần thêm lượt vẽ và chỉnh ngưỡng; bộ này giữ inverted hull.
- **Dáng, ngôn ngữ hình khối và phóng đại.** Đồ stylized đẹp nhờ đường bao rõ, ít khối to và nhiều chi tiết nhỏ có chủ đích (tay nắm, chân, núm), phóng to một chút những chi tiết cần đọc. Không thêm chi tiết chỉ để đông.
- **Lớp cắt kể chuyện.** Mặt cắt có vỏ, lớp cách nhiệt, lòng trong (3 màu) cho người xem biết vách dày và làm bằng gì, rẻ hơn nhiều so với cắt bằng mặt phẳng và bịt nắp bằng stencil.

**Tìm model miễn phí trước.** Dùng [tools/free3d.py](docs/free3d.md) để tìm mẫu sát thực tế. Ưu tiên hình học chính xác, vật liệu rõ khi phóng to, cấu tạo và khớp phù hợp. Xem ảnh thật và bản render nhiều góc, so ít nhất hai ứng viên nếu có. Ghi lý do chọn, nguồn và giấy phép trong `FACTS.md`. Không dùng dịch vụ tính phí, không tải hàng loạt. Khi cần, tự dựng thêm các cụm bị thiếu và mặt cắt dựa trên nguồn. Hàm `model()` đọc GLB cục bộ. Dùng `mode:'pbr'` để giữ vật liệu gốc và khớp xương có sẵn. Xem [docs/modeling.md](docs/modeling.md).

**Các hàm trong `M` (`kit/web/parts.js`), mọi hàm đều tô 2 tông và có viền như `part`:**

| Hàm | Dùng cho |
|---|---|
| `rbox(x0,x1,y0,y1,z0,z1,bán_kính_bo,màu,tuỳ_chọn)` | Mọi hộp nhìn thấy: vỏ, cửa, kệ, bảng mạch. Thay `box` trừ sàn và tường. |
| `plate(w,h,dày,bo,màu)`, `frame(w,h,viền,dày,bo,màu)`, `extrude(shape,dày,màu)` | Tấm bo góc, khung có lỗ, tấm theo hình riêng (vát mép sẵn). |
| `pipe(điểm,r,màu,tuỳ_chọn,bán_kính_uốn)`, `pathPoints(điểm,uốn)` | Ống đi theo các điểm, góc uốn cong (mặc định 3 lần bán kính ống). Dòng chảy đi theo `pathPoints` của cùng các điểm đó. |
| `serpentine(…)`, `helix(p0,p1,r,vòng)`, `wire(điểm,r,màu)` | Dàn ống ngoằn ngoèo, ống quấn lò xo, dây điện mảnh. |
| `fins(…)`, `vent(w,h,n,…)`, `repeat(hình,n,đặt,màu)` | Lá tản nhiệt, khe gió, chi tiết lặp (gộp thành 1 mesh để nhanh). |
| `screw`, `gasket`, `barHandle`, `knob`, `foot`, `hinge` | Ốc, gioăng cửa, tay nắm, núm xoay, chân, bản lề. |
| `sticker(w,tỉ_lệ,vẽ)`, `ratingPlate(w)` | Tem in phẳng vẽ bằng canvas; tem thông số chỉ có vạch màu, không chữ, không hãng. |
| `contactShadow(rộng,sâu,{r,soft,strength})` | Bóng mờ dưới chân vật (5.2), đặt ở độ cao mặt đỡ + 1 mm. Một tấm phẳng, gần như không tốn thời gian dựng. |
| `layeredWall(x0,x1,y0,y1,z0,z1,trục,hướng_ngoài,{skin,core,liner})`, `fade(nhóm,a)` | Vách 3 lớp gồm vỏ, bọt cách nhiệt và lòng nhựa. Tách phần che khuất, giữ mặt cắt đặc. |

**Công thức cho một vật:**
1. Đường bao trước: 3 đến 6 khối lớn bằng `rbox`, bo 6 đến 18 mm cho thân, 2 đến 6 mm cho chi tiết.
2. Mỗi chỗ ráp thật là một mảnh riêng: cửa tách khỏi thân 3 đến 5 mm, gioăng, bản lề, tay nắm, chân. Đây là nguồn đường mực bên trong.
3. Thêm 1 đến 3 chi tiết "chữ ký" cho mỗi bộ phận được nói tới: lá tản nhiệt cho dàn lạnh, đế và mối hàn cho máy nén, ống quấn cho ống mao. Bộ phận không được nói tới thì để đơn giản.
4. Ống luôn uốn cong ở góc (`pipe`), không gấp vuông; ống nhỏ hơn ống chính.
5. Giữ bề dày của vách. Dùng `layeredWall` cho vách nhiều lớp, `shellArc` cho vỏ tròn. Tách hoặc ẩn mặt che thay vì chồng các lớp mờ.
6. Lòng vật có đồ thật ở đúng tỉ lệ (với tủ lạnh: hộp sữa, lọ, bát, trứng, rau), nhưng không che bộ phận đang nói.
7. Mỗi vật đứng trên sàn hay mặt bàn có `contactShadow` ngay dưới, cỡ bằng chân đế.
8. Nếu quay trong phòng, dùng vài vật xung quanh để gợi tỉ lệ. Nếu quay studio, giữ nền sạch, bóng tiếp xúc và mốc tỉ lệ phù hợp.
9. Chạy `DETAIL=0 node ../../kit/render.mjs still …` và bản thường ở cùng giây, đặt cạnh nhau: bản thường phải đọc rõ hơn, không rối hơn.

**Danh sách kiểm chất lượng model (chấm trên 3 ảnh mẫu):**
- Không còn hộp cạnh vuông ở vật chính, trừ sàn, tường, kính mỏng.
- Ở cảnh toàn, thấy ít nhất 3 đường mực bên trong vật (khe cửa, gioăng, tay nắm…), không chỉ đường bao.
- Mỗi bộ phận có nhãn có ít nhất 1 chi tiết riêng nhận ra được khi đứng một mình.
- Ống không gấp góc vuông; giọt dòng chảy nằm trên ống, không lơ lửng.
- Vật trên sàn và trên bàn có bóng tiếp xúc mờ, không viền cứng, không đổ dài.
- Khi cắt lớp: thấy 3 lớp vách; không có mảng xám đục phủ lòng vật; viền trong suốt không chồng nhiều lớp.
- Chi tiết nhỏ dưới 1,5 px không nhấp nháy khi máy đẩy (nếu có, phóng to hoặc bỏ).
- Không chữ, logo hay hình dáng nhận ra được của hãng nào; tem chỉ có vạch màu.
- Tên kênh vẫn đọc được và không bị chi tiết mới che.
- Thời gian dựng: chạy `render.mjs video thu.mp4 0 90` và ghi `ms/frame`. Tủ lạnh mẫu trên CPU 4 nhân: khoảng 0,6 đến 0,7 s mỗi khung (cảnh mẫu cũ khoảng 0,2 s khi đo cùng cách), tức khoảng 30 phút cho video 95 s; có card đồ hoạ thì nhanh hơn nhiều. Vượt 1 s mỗi khung thì giảm số đoạn của hình tròn xoay, gộp chi tiết lặp bằng `repeat`.

### D.4 Cài đặt

**Chung cho mọi máy:**
```sh
cd kit
npm install                                   # three 0.187.0, gl 10.0.0-rc.2, @napi-rs/canvas 1.2.1, @fontsource/be-vietnam-pro 5.3.1
cd ..
pip install numpy soundfile soxr               # cho kit/mix.py
```
- Cần Node.js 22 trở lên, ffmpeg, và Python 3 với `numpy`, `soundfile`, `soxr` cho `mix.py` (`timeline.py` không cần gói nào).
- Không tải trình duyệt nào. `npm install` lấy gói từ registry.npmjs.org; gói `gl` tải thêm file đã biên dịch sẵn cho máy của bạn từ trang phát hành của nó trên GitHub. Không đổi hay bỏ biến môi trường nào để cài.
- **Nếu một bước cài bị chặn** (bộ kiểm tra an toàn của phiên AI từ chối, proxy không cho tải, quản trị máy cấm): dừng lại, báo người dùng đúng lệnh bị chặn và thông báo lỗi. Không thử đường khác để lấy cùng thứ đó: không đổi nguồn tải, không đổi hay bỏ biến môi trường, không cài trình duyệt bằng apt hay cách khác, không chép file chạy vào repo.
- Cách dựng bằng Chromium (`render.mjs --browser`) chỉ là tuỳ chọn, cho máy của bạn đã cho phép có Chromium: thêm `npx playwright-core install chromium` (khoảng 150 MB), hoặc đặt `CHROME_PATH` trỏ tới Chrome có sẵn. Nếu máy đặt `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` hay `PLAYWRIGHT_DOWNLOAD_HOST`, đó là chủ máy chặn trình duyệt: dùng cách mặc định, đừng gỡ hai biến đó.

**CPU hay card đồ hoạ:**
- Mặc định `render.mjs` chọn tự động (`--backend=auto`): trên Linux không có màn hình nó vẽ bằng CPU qua SwiftShader. Chạy được trên mọi máy, kể cả máy cloud không có card, nhưng chậm hơn card.
- Thêm `--gpu` (hoặc `GPU=1` cho `build.sh`) để dùng card: Windows dùng Direct3D 11, macOS dùng Metal, Linux có màn hình dùng OpenGL. Có thể chọn thẳng bằng `--backend=d3d11|metal|opengl|swiftshader` hoặc biến `HEADLESS_GL_BACKEND`. Chạy `node ../../kit/render.mjs check --gpu` (từ thư mục video) trước: dòng `renderer` phải có tên card (ví dụ "NVIDIA GeForce GTX 1070 Ti"). Nếu vẫn ghi SwiftShader, thử `--backend=d3d11`; vẫn không được thì dùng cách dựng bằng trình duyệt `--browser --gpu` (thêm `--headed` nếu driver cần cửa sổ thật).
- CPU hay card, Node hay trình duyệt đều cho ra cùng hình; chỉ khác tốc độ. Nếu thấy khác màu hay khác viền giữa hai cách, đó là lỗi cần báo.

**Windows** (chưa thử trong bộ này):
- Cài Node.js 22 trở lên, Python 3.11 trở lên, ffmpeg (`winget install Gyan.FFmpeg`), Git for Windows (để có Git Bash).
- `pip install numpy soundfile soxr`, rồi làm các bước "Chung cho mọi máy" ở trên.
- Chạy `build.sh` trong Git Bash. Nếu `python3` không có, `build.sh` tự dùng `python`.

**Giọng đọc VieNeu-TTS v3 Turbo:**
```sh
pip install vieneu==3.8.7 --no-deps
pip install "sea-g2p>=0.9.1" "onnxruntime>=1.20" numpy soundfile soxr "kaldi-native-fbank>=1.20" "tokenizers>=0.20" huggingface_hub PyYAML librosa
python3 tools/setup_voice.py                  # ở gốc repo: tải model vào models/ (không đưa lên Git)
```
- `tools/setup_voice.py` tải thư mục `onnx_update` của `pnnbao-ump/VieNeu-TTS-v3-Turbo` vào `models/vieneu/` và codec `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX` vào `models/moss_codec/`, dưới dạng file thật (không symlink của bộ đệm Hugging Face, vì onnxruntime báo lỗi "External data path escapes model directory").
- `kit/tts_vieneu.py` tự dùng hai thư mục đó; muốn để model chỗ khác thì đặt biến `VIENEU_ONNX` và `MOSS_CODEC`. Gói vieneu 3.8.7 không chuyển `codec_dir` vào bộ chạy ONNX; `tts_vieneu.py` tự vá chỗ đó lúc chạy, không cần sửa gói.
- Dự phòng: xem 7.1.
- Xem [URL cần mở theo tác vụ](docs/sandbox.md) và [danh sách tên miền](docs/sandbox-domains.txt) cho pip, Hugging Face, Xet và CDN.

### D.5 Khi đưa cho AI khác

- AI có chạy mã (Claude Code, Codex…): bảo nó clone repo CreorKit và làm theo `AGENTS.md`. Chỉ được sửa `videos/<slug>/scene.js` và `videos/<slug>/script.json`; không viết bộ dựng mới, không đổi sang công cụ 3D khác.
- AI chỉ chat: dán phần 0 (đã điền) và phần 1 đến 9 của file này, yêu cầu `script.json` và nếu cần bản nháp `scene.js` theo D.3. Bạn tự chạy `kit/` trên máy.
- Đừng để AI nói đã dựng hay đã kiểm hình khi nó không chạy được mã.

---

## 0. Phiếu điền chủ đề (điền trước khi dán)

```
CHỦ ĐỀ:            {{ví dụ: tủ lạnh / bồn rửa bị tắc / ổ cắm nối dài nóng chảy}}
LOẠI:              {{đồ vật | vấn đề đời thường | hiện tượng | so sánh hai thứ}}
CÂU HỎI LÕI:       {{câu người xem tự hỏi mà chưa biết đáp án}}
NGỘ NHẬN PHỔ BIẾN: {{điều nhiều người tin mà sai; để trống nếu không có}}
SỰ THẬT ĐÃ BIẾT:   {{1 đến 5 dòng, mỗi dòng: sự thật | nguồn (đường dẫn hoặc tên tài liệu)}}
                   {{để trống thì AI tự tìm, nhưng phải ghi nguồn cho từng dòng}}
ĐỘ DÀI:            {{60 | 90 | 120}} giây (mặc định 90)
BỐI CẢNH:          {{bếp | nhà tắm | phòng giặt | phòng khách | ban công | gầm bồn rửa…}}
NGƯỜI XEM:         {{mặc định: người lớn Việt Nam, không chuyên kỹ thuật, xem trên điện thoại}}
TÊN KÊNH:          {{tên kênh của bạn, đúng chữ hoa và dấu; để trống thì AI sẽ hỏi}}
GÓC ĐÃ LÀM RỒI:    {{chủ đề/góc kể mà kênh hoặc bộ này đã làm, để tránh trùng}}
ĐIỀU CẤM THÊM:     {{ví dụ: không nhắc hãng X; không nói về giá}}
```

---

## 1. Yêu cầu (dán nguyên văn)

> Bạn là biên kịch và đạo diễn video giải thích khoa học đời thường cho Facebook Reels, TikTok và YouTube Shorts. Hãy làm một video dọc 1080×1920, 30 fps, dài đúng `{{ĐỘ DÀI}}` giây (sai lệch ±10 %), về `{{CHỦ ĐỀ}}`, trả lời `{{CÂU HỎI LÕI}}`.
>
> Mục tiêu theo thứ tự ưu tiên: (1) **đúng sự thật**, (2) **người xem ở lại tới câu cuối**, (3) xem xong hiểu được một nguyên lý và nhớ được một con số.
>
> Hình là **3D thật** kiểu **cel-shaded** có phản sáng theo vật liệu, viền theo cấp độ chi tiết và mặt cắt có bề dày. Chọn bối cảnh tự nhiên hoặc nền studio phù hợp với chủ đề.
>
> Lời đọc tiếng Việt giọng nam miền Bắc (VieNeu-TTS v3 Turbo, preset "Hải Đăng"), xưng "mình" và "bạn", câu ngắn kiểu trò chuyện, có năng lượng, không giọng đọc bản tin.
>
> Viết kịch bản theo **luật giữ chân ở phần 3** và **bảng nhịp ở phần 4**: móc câu trong 3 giây đầu, mỗi 10 đến 15 giây có một "móc lại", ít nhất một câu đố cho người xem đoán trước khi giải, ít nhất một chi tiết bất ngờ có nguồn, một hoặc hai chỗ hài hước gắn với nội dung, và câu kết nối vòng về khung hình đầu.
>
> **Giật gân nhưng đúng:** mọi con số, kỷ lục, hậu quả phải có nguồn trong FACTS.md (luật ở phần 2). Không bịa số, không phóng đại, không hứa điều video không trả lời. Bố trí bên trong vật được phép minh hoạ, nhưng phải ghi "BỐ TRÍ BÊN TRONG CHỈ MINH HOẠ".
>
> **Tên kênh:** nếu `{{TÊN KÊNH}}` đã điền, hoặc tôi đã cho bạn biết tên kênh của tôi trước đó (trong cuộc trò chuyện này hay trong ghi nhớ của bạn), dùng đúng tên đó và ghi một dòng ở đầu câu trả lời: "Tên kênh trên vật: …". Nếu bạn chưa biết, **hỏi tôi tên kênh trước khi làm bất cứ phần nào khác**, rồi chờ tôi trả lời. Không đoán, không dùng tên kênh tham khảo. Tên kênh được in khéo léo lên bề mặt vật chính theo phần 5.8.
>
> Theo đúng thông số hình, chữ, tiếng ở phần 5 đến 7. Không chép logo, tên kênh, thẻ tên kênh, watermark, nhạc, hình hay cảnh quay của kênh khác; chỉ học phong cách (phần 8).
>
> Giao theo đúng thứ tự ở phần 1.1. Trước khi dựng cả video, xuất 3 ảnh tĩnh (khung đầu tiên, một cận cảnh, một cảnh rộng cắt lớp) để tôi duyệt kiểu hình.

### 1.1 Những gì phải giao, theo thứ tự

1. **FACTS.md**: bảng sự thật (mẫu ở phần 2.2).
2. **3 phương án góc kể và tiêu đề**, mỗi phương án 1 dòng: kiểu móc câu (phần 3.2), tiêu đề, vì sao người xem tò mò. Chọn 1 và nói lý do.
3. **Kịch bản**: bảng `id | nhịp | thiết bị giữ chân | lời đọc | số tiếng | giây ước tính`. Giây ước tính = số tiếng ÷ 4,5 (tốc độ đo được của giọng Hải Đăng).
4. **Bảng nhịp**: điền mẫu ở phần 4 với mốc giây thật của kịch bản, ghi rõ từng móc lại ở giây nào.
5. **Danh sách cảnh**: mỗi câu một cảnh, ghi khung (toàn/trung/cận), máy quay, vật chuyển động. Thêm một dòng ghi tên kênh in ở bề mặt nào, cỡ và màu chữ (phần 5.8).
6. **Chữ trên hình theo thời gian**: tiêu đề, thẻ mục, nhãn bộ phận, ô số, thẻ câu đố, tem SAI/ĐÚNG.
7. **Tiếng động theo thời gian** (phần 7.2).
8. **Ảnh bìa và chữ đăng bài**: chữ ảnh bìa, 2 đến 3 dòng mô tả, 1 đến 2 hashtag liên quan, dòng nguồn.
9. **Tự kiểm tra**: chấm từng mục của phần 9, mục nào chưa đạt thì sửa trước khi giao.
10. **script.json** theo mẫu ở phần 10.2 (nếu có shell thì dùng file này để đọc lời và dựng).

---

## 2. Luật sự thật: "giật gân nhưng đúng"

### 2.1 Luật
1. **Không có nguồn thì không có trong video.** Mỗi con số, kỷ lục, hậu quả, so sánh, cơ chế phải có ít nhất một nguồn ghi trong FACTS.md, kèm câu trích ngắn và ngày đọc.
2. **Thứ tự tin cậy nguồn:** cơ quan nhà nước, tổ chức tiêu chuẩn, trường đại học, bảo tàng > thông số của nhà sản xuất > báo lớn dẫn lại nguồn gốc > blog. Không dùng một mình Wikipedia, diễn đàn, video khác hay câu trả lời của AI. Khi nguồn là của một bên có lợi ích (hãng, nền tảng quảng cáo), ghi rõ điều đó.
3. **Nói đúng mức chắc chắn của nguồn.** Nguồn nói "khoảng", "ước tính", "thường", "có thể" thì video cũng nói vậy. Không đổi "có thể" thành "chắc chắn". Khi câu móc cần thật ngắn, chữ "ước tính" được đặt trên ô số thay vì trong lời đọc, nhưng không được mất hẳn.
4. **Làm tròn theo hướng an toàn** và ghi giá trị gốc trong FACTS.md. Đổi đơn vị (°F sang °C, gallon sang lít) thì ghi phép đổi.
5. **Kỷ lục và chuyện có thật** (ví dụ một sự cố nổi tiếng) phải có ngày, nơi và nguồn. Nói rõ đó là một trường hợp, không biến nó thành "chuyện xảy ra ở mọi nhà".
6. **Giật gân là chọn sự thật gây ngạc nhiên nhất, không phải nói quá sự thật.** Phóng đại chỉ được dùng như câu đùa rõ ràng là đùa (ví dụ "to bằng mười một chiếc xe buýt", nếu nguồn đưa ra phép so sánh đó; hoặc cảnh tưởng tượng có ghi "GIẢ SỬ").
7. **Tiêu đề phải được trả lời trong video.** Không câu hỏi treo mà video không giải. Không "bạn sẽ sốc", "99 % người không biết" nếu không có số liệu cho câu đó. Meta ghi rõ tránh nội dung gây hiểu lầm hay câu kéo (baiting).
8. **Ngộ nhận phải được bác rõ.** Nêu ngộ nhận như một câu hỏi hoặc trong ngoặc kép, rồi đóng tem SAI và giải ngay trong câu sau. Không để câu sai đứng một mình lâu, vì nghiên cứu cho thấy video trình bày ngộ nhận mà không bác lại làm người xem hiểu sai mà vẫn tưởng mình hiểu.
9. **An toàn:** không hướng dẫn làm việc nguy hiểm (tháo máy đang cắm điện, trộn hoá chất, sửa gas, leo cao). Mẹo cuối video chỉ là việc ai cũng làm an toàn được, hoặc "gọi thợ". Chủ đề sức khoẻ, điện, gas, thực phẩm: lấy nguồn từ cơ quan chuyên môn.
10. **Không nhãn hiệu:** vật vẽ chung chung, không logo. Số liệu lấy từ một model cụ thể thì ghi "ví dụ: một máy loại …" và để tên model trong FACTS.md, không đọc lên.
11. **Bố trí bên trong được minh hoạ đơn giản**, nhưng thứ tự, chiều đi của dòng chảy (nước, điện, khí, lực) phải đúng như nguồn. **Vị trí bộ phận chỉ nói cụ thể khi có nguồn** ("nhiều tủ giấu dàn nóng trong thành bên" có nguồn; "ở ngăn đông", "phía sau tủ" không đúng với mọi tủ thì nói "bên trong tủ").
12. **Suy luận hiển nhiên** (ví dụ "cống ngoài nhà là cống chung") được dùng, nhưng ghi riêng trong FACTS.md ở mục "Suy ra từ nguồn" để người duyệt thấy.

### 2.2 Mẫu FACTS.md

```markdown
# FACTS: {{CHỦ ĐỀ}}
Ngày kiểm: {{dd/mm/yyyy}}

| # | Câu dùng trong video (id) | Giá trị trong video | Giá trị gốc + đơn vị | Nguồn (tên, đường dẫn) | Câu trích ngắn | Ghi chú (đổi đơn vị, làm tròn, nguồn có lợi ích?) |
|---|---|---|---|---|---|---|
| F1 | L01 | 4 °C | 40 °F | FDA, Refrigerator Thermometers | "keep … at 40 °F or below" | 40 °F = 4,4 °C, làm tròn xuống |

## Câu cơ chế (không có số nhưng phải đúng)
| # | Câu (id) | Nguồn |

## Suy ra từ nguồn (không phải số liệu)
- Câu (id): suy luận, dựa trên F…

## Phần minh hoạ (không phải sự thật kỹ thuật)
- Bố trí bên trong vật, màu sắc, tỉ lệ.
```

---

## 3. Luật giữ chân người xem (biến nghiên cứu thành luật viết)

### 3.1 Mười lăm luật
1. **Móc câu trong 3 giây đầu, bằng cả tiếng lẫn hình.** Khung hình đầu tiên đã có vật chính, chuyển động và tiêu đề; câu 1 **tối đa 11 tiếng** để đọc xong trước giây 3 (ở 4,5 tiếng/giây, bắt đầu ở 0,4 s, 12 tiếng đã sang giây 3,1). Không chào hỏi, không giới thiệu kênh, không màn đen.
2. **Câu 1 tạo một khoảng trống thông tin** người xem muốn lấp: con số nghịch lý, ngộ nhận, câu hỏi đặt cược, hậu quả thật. Cụ thể, không chung chung ("Tủ lạnh không hề tạo ra lạnh" thay vì "Tủ lạnh có nhiều điều thú vị").
3. **Câu 2 hoặc 3 đặt cược và hứa trả lời:** vì sao điều này đáng biết với chính người xem (tiền điện, mùi hôi, tắc ống, an toàn) và "tới cuối video bạn sẽ biết…". Chỉ hứa điều video trả lời.
4. **Nhìn vào bên trong sớm:** cảnh khám phá bên trong (vỏ chuyển trong suốt, cắt lớp, chui vào trong) xảy ra trước giây 10. Đây là cú đổi hình lớn đầu tiên. Nghĩa là **các câu trước câu khám phá cộng lại tối đa khoảng 30 tiếng**, thường là 2 hoặc 3 câu. Câu dẫn vào cảnh này dùng lời chung, hợp với chủ đề, không mặc định "bổ đôi" (sửa 13/12/2026 theo yêu cầu của chủ kênh, vì phần lớn video không thật sự cắt đôi vật). Chọn động từ đúng với điều hình đang làm, tối đa khoảng 8 tiếng:
   - Chung, dùng được gần như mọi chủ đề: "Cùng xem bên trong … nhé.", "Chuyện gì đang xảy ra bên trong …?", "Cùng khám phá bên trong … nào."
   - Vỏ chuyển trong suốt: "Giờ nhìn xuyên qua lớp vỏ nào."
   - Có nắp hay vỏ tháo được: "Mình mở … ra xem nhé."
   - Theo dòng chảy (nước, điện, khí): "Đi theo dòng nước xuống dưới nào."
   - Vật rất nhỏ hoặc thu nhỏ vào trong: "Thu nhỏ lại, chui vào trong xem nhé."
   - Chỉ nói "bổ đôi" hay "cắt đôi" khi hình thật sự tách vật làm hai nửa.
5. **Mỗi 10 đến 15 giây một móc lại** (thiết bị ở 3.3): câu hỏi mới, câu đố, con số bất ngờ, đổi cảnh lớn, gag, "nhưng đây mới là chỗ lạ". Thẻ mục mới hay cắt cảnh thường **không** tính là móc lại. Không đoạn nào quá 15 giây chỉ liệt kê bộ phận. Chỗ hay bị hổng nhất là đoạn "cơ chế cuối → Vì vậy → mẹo": đặt cú lật hoặc câu đùa gọi lại vào đó.
6. **Mở vòng nhỏ trước khi đóng vòng cũ.** Trả lời một câu hỏi thì gieo luôn câu hỏi kế tiếp trong cùng câu hoặc câu sau ("…nhưng hơi lạnh ấy lấy từ đâu ra?"). Câu hỏi lớn nhất (câu hỏi lõi) chỉ được trả lời trọn vẹn ở 75 đến 90 % thời lượng.
7. **Ít nhất một câu đố "đoán trước khi xem"** ở khoảng 25 đến 45 % thời lượng: 2 hoặc 3 lựa chọn hiện trên hình, đếm ngược 3 giây, máy quay vẫn chuyển động nhẹ, rồi mới giải. Hỏi người xem đoán trước làm họ hiểu sâu hơn khi xem đáp án. **Mỗi lựa chọn sai phải sai theo chính nguồn**; bỏ lựa chọn "nửa đúng" (ví dụ "nước sôi làm nứt ống" có thể đúng với vài loại ống). Lựa chọn sai hay nhất là điều người xem hay tin.
8. **Chi tiết "đắt" nhất không để dồn về cuối.** YouTube khuyên đưa nội dung hấp dẫn sớm hơn vì người xem giảm dần theo thời gian. Xếp: chi tiết bất ngờ thứ nhất trước giây 20, chi tiết thứ hai ở giữa, chốt nguyên lý ở cuối.
9. **Hài hước phải gắn với nội dung** (phép so sánh đời thường, nhân hoá bộ phận, cảnh "nếu không có…", tự giễu nhẹ). Không đùa chê bai người, vùng miền, giới tính, nghề nghiệp; không đùa không liên quan. Tối đa 1 gag mỗi 20 giây, mỗi gag 1 câu.
10. **Một nguyên lý, một con số chính.** Cả video xoay quanh một ý "Vì vậy…" và một con số được nhắc ở đầu và cuối. Bỏ những chi tiết hay nhưng không phục vụ ý chính.
11. **Câu ngắn, 8 đến 25 tiếng, một ý mỗi câu.** Viết số bằng chữ trong lời đọc ("bốn độ"), trên hình dùng chữ số ("4 °C"). Tránh từ chuyên môn; nếu cần thì gọi tên một lần kèm giải thích bằng lời thường.
12. **Nói với người xem:** "bạn", câu hỏi tu từ, "thử đoán xem", "để ý chỗ này". Không đọc như sách giáo khoa.
13. **Hình chỉ đúng chỗ đang nói** (nhãn hiện đúng lúc nhắc tên, máy quay đẩy vào đúng bộ phận). Mỗi câu phải có một thứ đang chuyển động trên hình.
14. **Kết bằng trả lời câu hỏi lõi với con số chính, rồi một câu nối vòng.** Sau câu trả lời lõi chỉ còn tối đa 2 câu; mẹo và lời khuyên đặt trước câu trả lời hoặc lồng vào giữa video (dạng "đoán con số"). Câu nối vòng làm khung cuối khớp khung đầu (cùng góc máy, cùng vật). Không "cảm ơn đã xem", không "hẹn gặp lại", không kêu gọi bấm theo dõi bằng lời. Có thể có một câu hỏi mở cho bình luận nếu nó thật sự liên quan ("Nhà bạn để tủ lạnh sát tường không?").
15. **Tổng lời đọc chiếm 70 đến 78 % thời lượng.** Phần còn lại là khoảng thở, dừng câu đố, giữ hình sau câu quan trọng. Ở tốc độ 4,5 tiếng/giây: video 60 s ≈ 190 đến 210 tiếng, 90 s ≈ 285 đến 315 tiếng, 120 s ≈ 380 đến 420 tiếng.

### 3.2 Thực đơn móc câu (chọn 1 cho câu 1, có thể ghép thêm 1 cho câu 2)

| Kiểu | Khi nào dùng | Mẫu câu (thay chỗ trống) | Ví dụ |
|---|---|---|---|
| **Nghịch lý con số** | Có một con số nhỏ/lớn bất ngờ | "…mà chỉ tốn …" / "…to bằng …" | "Rửa mười ba bộ bát đĩa mà chỉ tốn chín lít rưỡi nước." |
| **Phá ngộ nhận** | Có điều nhiều người tin sai | "… không hề …, mà …" | "Nước sôi không thông được ống, nó chỉ đẩy mỡ đi xa hơn." |
| **Câu đố đặt cược** | Có một câu hỏi có/không hay A/B mà đáp án ngược trực giác | "Nếu …, thì … hay …?" | "Mở toang tủ lạnh giữa trưa hè, phòng mát hơn hay nóng hơn?" |
| **Hậu quả thật** | Có sự cố, kỷ lục, chi phí có nguồn | "Một …, nặng/dài …, bắt đầu từ …" | "Một khối mỡ nặng một trăm ba mươi tấn bắt đầu từ những cái chảo." |
| **Bên trong có gì** | Vật quen mà ít ai thấy bên trong | "Dưới/Sau/Trong … có gì?" | "Bên trong ổ cắm nối dài có gì?" |
| **So sánh hai thứ** | Hai loại quen thuộc khác nhau | "… và …: vì sao khác cả cách dùng?" | "Ấm siêu tốc và nồi trên bếp ga: vì sao đun nước khác nhau?" |
| **Giả định "Nếu bạn…"** | Cơ chế lộ ra khi bỏ một bộ phận | "Nếu bỏ … đi, chuyện gì xảy ra?" | "Nếu không có đoạn ống cong này, nhà bạn sẽ…" |
| **Thói quen ai cũng làm** | Thói quen phổ biến gây hại có nguồn | "Việc bạn làm mỗi ngày …" | "Đổ nước sôi theo dầu mỡ để thông ống, thật ra là…" (không mỉa người xem) |

Luật cho tiêu đề trên hình và ảnh bìa: tối đa 2 dòng, tối đa 10 tiếng, một từ khoá trong ô vàng, là câu hỏi hoặc khẳng định ngược đời, khớp đúng câu 1 của lời đọc, và **video trả lời được đúng câu đó**. Ví dụ đã sửa khi thử: "Khối mỡ 130 tấn bắt đầu từ bồn rửa?" khẳng định nhiều hơn nguồn (khối mỡ có cả khăn ướt từ bồn cầu), nên đổi thành "Khối mỡ nặng 130 tấn từ đâu ra?".

### 3.3 Thực đơn thiết bị giữ chân và chỗ đặt

| Nhóm | Thiết bị | Cách làm trên hình và lời | Chỗ đặt tốt nhất | Luật |
|---|---|---|---|---|
| **Hóc búa** | Câu đố A/B/C | Hỏi, hiện 2 đến 3 lựa chọn (thẻ câu đố, phần 6), đếm ngược 3 s, "Bạn chọn gì?", rồi giải | 25 đến 45 % | Đáp án phải ngược trực giác nhưng giải được bằng cơ chế trong video |
| | Đoán con số | "Thử đoán xem… bao nhiêu?", hiện ô "?" rồi lật ra số thật | 15 đến 60 % | Số phải có nguồn |
| | Câu đố treo | Đặt ở 10 %, giải ở 75 % ("Giữ câu này trong đầu nhé") | đầu và cuối | Chỉ 1 câu treo mỗi video |
| **Bất ngờ** | Lật ngộ nhận | Thẻ ngộ nhận trong ngoặc kép, tem đỏ SAI, câu giải ngay sau | 10 đến 40 % | Luật 2.1.8 |
| | Đổi quy mô | Phóng to/thu nhỏ đột ngột, so với vật quen ("bằng 11 xe buýt") | bất kỳ | Phép so sánh lấy từ nguồn hoặc tự tính và ghi phép tính |
| | Cú lật vai trò | "Thủ phạm thật là…": máy quay quay sang vật không ai ngờ | 40 đến 70 % | Có nguồn |
| | Đáp án sai hợp lý | Ngay trước khi giải câu đố treo, nói ra đáp án mà người xem đang nghĩ là đúng ("Khoan đã… vậy thì phòng phải giữ nguyên chứ?"), rồi "Chưa đâu." và giải | 65 đến 80 % | Rất hợp làm móc lại ở đoạn cuối; đáp án sai phải là suy luận tự nhiên từ phần đã giải thích |
| **Giật gân / kịch tính** | Hậu quả thật | Cảnh "nếu cứ thế mãi": vật xấu đi theo thời gian (tua nhanh), ô số tăng dần | 50 đến 70 % | Chỉ hậu quả có nguồn; không doạ |
| | Đếm ngược / chạy đua | Ô số đếm, đồng hồ, mực nước dâng tới vạch đỏ | bất kỳ | Thời gian thật hoặc ghi "TUA NHANH" |
| | Đặt cược cá nhân | "Chuyện này đang xảy ra trong ống nhà bạn" | 0 đến 15 % | Chỉ nói khi đúng với hầu hết nhà |
| **Hài hước** | So sánh đời thường | "Giống như bạn đổ mồ hôi cho đỡ nóng" | cạnh câu cơ chế khó | Phép so sánh phải đúng về khoa học |
| | Nhân hoá bộ phận | Bộ phận "làm việc chăm chỉ", máy quay rung nhẹ, tiếng "hự" | gag ngắn ≤ 2 s | Không thêm mắt mũi, giữ phong cách bộ |
| | Cảnh "nếu không có…" | Bỏ bộ phận đi, mọi thứ hỏng theo kiểu hoạt hình (nước phun ngược, mùi bay lên) | giữa video | Ghi "GIẢ SỬ" ở ô ý chính |
| | Đóng băng + tiếng đĩa xước | Hình dừng 0,4 s, tiếng xước, câu "Khoan đã." | ngay trước cú lật | Tối đa 1 lần mỗi video |
| | Gọi lại câu đùa | Nhắc lại một hình ảnh đùa đã dùng ở đầu, gắn vào mẹo ("mỡ đã thích bám thì cho nó bám vào tờ giấy") | phần mẹo, kết | Câu đùa gốc phải xuất hiện trước đó ít nhất 30 s |
| **Nhịp** | Đổi cảnh lớn | Toàn cảnh ↔ cận cảnh, đổi góc 90° | mỗi 3 đến 6 s | Cắt thẳng, không chuyển mờ |
| | Thẻ mục mới | "2 · NÉN KHÍ" trượt vào | đầu mỗi phần | Đánh số để người xem thấy tiến độ |
| | Kết nối vòng | Câu cuối dẫn về câu đầu, khung cuối giống khung đầu | 100 % | Xem luật 3.1.14 |

Mã thiết bị dùng trong cột "thiết bị giữ chân" và trong `script.json` (trường `device`): `moc-cau`, `dat-cuoc-ca-nhan`, `cau-do-treo`, `cau-do-abc`, `dem-nguoc`, `doan-so`, `lat-ngo-nhan`, `bat-ngo`, `doi-quy-mo`, `lat-vai-tro`, `dap-an-sai-hop-ly`, `hau-qua`, `tua-nhanh`, `so-sanh-doi-thuong`, `nhan-hoa`, `neu-khong-co`, `dong-bang`, `goi-lai`, `doi-hinh-lon`, `the-muc` (không tính là móc lại), `ket-noi-vong`.

Mật độ tối thiểu trong video 90 giây: 1 móc câu, 1 câu đố, 2 chi tiết bất ngờ, 1 đến 2 gag, 1 hậu quả/đặt cược, 5 đến 7 lần móc lại, 1 kết nối vòng. Tối đa: không quá 1 câu đố treo, không quá 1 lần đóng băng, không quá 3 tem SAI/ĐÚNG.

---

## 4. Bảng nhịp mẫu (thay mốc giây theo độ dài)

### 4.1 Bản 90 giây (mặc định)

| # | Nhịp | Giây | Ngân sách tiếng | Lời đọc làm gì | Thiết bị giữ chân | Hình |
|---|---|---|---|---|---|---|
| 1 | Móc câu | 0,0 đến 3,0 | ≤ 11 | Câu 1: khoảng trống thông tin (3.2) | móc câu | khung đầu đã có vật, tiêu đề, chuyển động |
| 2 | Đặt cược + lời hứa | 3 đến 8 | 8 đến 20 | Vì sao đáng biết với bạn; "tới cuối video…" | đặt cược cá nhân | đẩy máy quay vào vật |
| 3 | Khám phá bên trong | 5 đến 10 | ~8 (trước nó tổng ≤ 30) | Câu dẫn chung, hợp chủ đề (3.1 luật 4), vd. "Cùng xem bên trong … nhé." | đổi hình lớn | vỏ chuyển trong suốt |
| 4 | Phần 1 cơ chế | 8 đến 28 | 60 đến 90 | 3 đến 5 câu, đi theo dòng chảy | bất ngờ 1 trước giây 20; so sánh đời thường; đoán con số | thẻ mục 1, nhãn |
| 5 | Câu đố | 28 đến 42 | 25 đến 30 + dừng 3 s | Hỏi, 2 đến 3 lựa chọn, đếm ngược, giải | hóc búa | thẻ câu đố, đếm ngược 3 s |
| 6 | Phần 2 cơ chế | 42 đến 60 | 55 đến 75 | 3 đến 4 câu | gag 1; móc lại ở ~45 | thẻ mục 2 và 3 |
| 7 | Cú lật / hậu quả | 60 đến 72 | 30 đến 40 | "Nhưng…" / "Nếu cứ thế mãi…" | giật gân hoặc bất ngờ 2 | đổi quy mô, ô số |
| 8 | Vì vậy | 72 đến 78 | 18 đến 22 | Chốt nguyên lý trong 1 câu | ô ý chính | cảnh rộng, cả vòng chạy |
| 9 | Mẹo / áp dụng | 78 đến 82 (hoặc lồng vào nhịp 4) | 0 đến 30 | 1 việc an toàn bạn làm được ngay | gọi lại câu đùa | cận vật thật |
| 10 | Trả lời lõi + nối vòng | 80 đến 86 | 25 đến 35 | Trả lời câu hỏi lõi (ở 75 đến 90 %), rồi tối đa 1 câu nối về câu 1 | đáp án sai hợp lý ngay trước; kết nối vòng | khung giống khung đầu |
| 11 | Ghi chú nguồn | 86 đến 90 | 0 | (im lặng) | | dải nguồn cuối |

Tổng ngân sách 90 s: khoảng 285 đến 315 tiếng. Hai bản thử ra 88,4 s với 295 tiếng và 95,1 s với 318 tiếng (bản sau sát trần 99 s).

### 4.2 Bản 60 giây
Gộp nhịp 4 và 6 thành một phần cơ chế (3 đến 4 câu), câu đố ở 15 đến 25 s, cú lật ở 35 đến 42 s, "Vì vậy" ở 42 đến 48 s, bỏ nhịp 9, kết ở 48 đến 56 s, nguồn 56 đến 60 s. Móc lại 4 lần.

### 4.3 Bản 120 giây
Thêm phần cơ chế thứ 3 (12 đến 15 s) giữa nhịp 6 và 7, thêm một câu đố đoán con số ở khoảng 60 %, thêm một gag. Móc lại 8 đến 9 lần. Không vượt 3 phút: các reel giải thích 3D nhiều lượt xem mà tác giả quan sát dài khoảng 2 đến 3 phút, nhưng mỗi phút thêm cần thêm một lý do để ở lại.

---

## 5. Phong cách hình 3D (cố định cho cả bộ)

### 5.1 Khung hình và dòng thời gian

| Mục | Giá trị |
|---|---|
| Kích thước | 1080×1920 (9:16), 30 fps |
| Mỗi câu lời đọc | một cảnh 3 đến 6 s |
| **Đầu video** | **khung đầu tiên là hình đầy đủ có tiêu đề, không mờ từ đen**; lời đọc bắt đầu ở 0,4 s (không mờ từ đen, để móc câu tới ngay) |
| Khoảng lặng giữa 2 câu cùng cảnh | 0,45 s |
| Khoảng lặng khi đổi cảnh | 0,85 s |
| Giữ thêm sau câu quan trọng | 0,6 đến 1,4 s (câu có hình cần nhìn, câu "Vì vậy…") |
| Dừng câu đố | 3,0 s sau câu hỏi (đếm ngược 3-2-1) |
| Cuối video | giữ 4,0 đến 4,5 s sau câu cuối (dải nguồn), khung cuối khớp khung đầu, mờ ra đen 0,5 s |

Đọc lời trước, đo độ dài từng câu, rồi mới dựng dòng thời gian theo độ dài thật. Không ép giọng cho khớp hình.

### 5.2 Tô màu (shader)
- Ánh sáng một hướng, vector hướng tới nguồn sáng (-0,55; 0,85; 0,65).
- Mặc định dùng `studio` với khóa sáng hai tông, ánh sáng môi trường, phản sáng theo vật liệu và bóng tiếp xúc theo chiều sâu. Dùng `classic` khi cần tái hiện cách tô màu cũ.
- Bóng tiếp xúc (thêm 13/12/2026): một mảng mờ màu #3B405A, độ đậm 0,28 đến 0,36, nhoè ra 3 đến 8 cm quanh chỗ vật chạm sàn hay mặt bàn, in phẳng ngay dưới vật (`M.contactShadow`). Chỉ cho vật đứng trên mặt phẳng: vật chính, tủ, chậu cây, đồ trên bàn. Không đổ dài theo hướng đèn.
- Hoạ tiết có thể dựng bằng shader hoặc từ ảnh màu nhúng trong GLB có quyền sử dụng. Kiểm tra đường nối UV khi quay cận.
- MSAA 4 mẫu.

### 5.3 Viền mực
- Inverted hull, đẩy đỉnh ra theo pháp tuyến **tính bằng pixel màn hình**. Màu #292B36.
- Độ dày: đồ lớn, thân vật 3,5 px; bộ phận 2,7 đến 3,0 px; đồ nhỏ cầm tay 3,0 px; lưới, giọt, sợi 1,6 đến 1,8 px; sàn và tường không viền.
- Vật trong suốt vẫn có viền, độ đậm = min(1; độ trong × 2,2). Ống tròn: pháp tuyến hướng ra ngoài (ống đen đặc là thứ tự đỉnh ngược).

### 5.4 Bảng màu (hex)

**Bối cảnh (giữ nguyên):**

| Nhóm | Màu |
|---|---|
| Nền ngoài cảnh | #F7F3EC |
| Sàn ván | #EAD8BB |
| Tường gạch | #E3EFE9 |
| Tủ dưới | #BCD6EE, khe #A9C7E3, chân #8E9AA6 |
| Tủ trên | #F6F1E7 |
| Mặt bàn | #F4EDE2 |
| Tay nắm, quai | #4A4F5C |
| Chậu cây | #E98D6C, lá #8FCF9A |

**Vật chính: chọn theo vai trò, không theo tên vật:**

| Vai trò | Màu |
|---|---|
| Vỏ ngoài | #DFE6EE, giữ đục các mảng còn lại ở mặt cắt |
| Lòng, khoang inox | #D6E0E9, đáy #BFCBD6, tối #C9D3DC |
| Bảng điều khiển | #4B5263, nút #9EC3E6, nút nguồn #E2504A, màn số nền #22262F chữ #7FE3C8 |
| Bộ phận chuyển động, bơm, quạt, cánh | #7FB2DC hoặc #8CC0EC; mô tơ #A7B3BF |
| Bộ phận nóng, đun, toả nhiệt | #F0955A (sáng thêm cam khi đang nóng) |
| Bộ phận xả, thải, nguy cơ | #F19A8A |
| Van, công tắc, điện | #F5C95A |
| Ống mềm / ống cứng | #8A96A3 / #E7ECF1 |
| Lưới, giá | #9AA8B6 |
| Cách nhiệt (bọt xốp) trong vách cắt | #F6DC8F |
| Lòng tủ nhựa, lớp trong của vách cắt | #EEF3F7 |
| Gioăng cao su sáng / lá tản nhiệt | #A7B3BF / #C9D3DC |
| Đồ dùng trong nhà (đĩa, cốc, bát, ly) | đĩa #FBFBF8 viền #5D9BE0, cốc #F7D47E, bát #F4B3AA, ly #D4EEF8 |

**Dòng chảy và chất:**

| Chất | Màu |
|---|---|
| Nước sạch | #4FB2F0 |
| Nước nóng | pha 25 đến 30 % về #F07F8F (vẫn đọc là xanh) |
| Nước bẩn / vụn | #B49A6A / #9A6338 |
| Khí, môi chất lạnh | #9FD8F5 |
| Khí, môi chất nóng | #F59A7A |
| Dầu mỡ lỏng / mỡ đông | #F2D98A / #EFE6C4 |
| Hơi nước | trắng, trong suốt 55 % |
| Dòng điện (nếu cần thấy) | chấm #FFD34D chạy theo dây |

**Màu nhấn:** đỏ #E2504A (cảnh báo, tem SAI), xanh dương #3D7FE0 (thẻ mục, chữ cái câu đố), vàng #FFD34D (từ khoá, con số chính, đếm ngược), xanh lá #43B97F (tem ĐÚNG, đáp án đúng).

Cần màu mới: chọn pastel có độ sáng gần các màu cùng nhóm, ghi vào bảng này kèm vai trò, và dùng lại ở các video sau.

### 5.5 Bối cảnh và vật thể
- Chọn theo `{{BỐI CẢNH}}`. Có thể dùng phòng, nền tự nhiên hoặc studio. Giữ đủ mốc tỉ lệ mà không che nội dung.
- Vật chính chung chung, **không nhãn hiệu**, kích thước thật (ghi kích thước vào FACTS.md nếu lấy từ nguồn).
- Tại nhịp `kham-pha`, mở một vùng hoặc tách cụm theo hướng lắp. Giữ chi tiết bên trong rõ nét.
- Bố cục thoáng: không để vật trước che bộ phận đang nói. Bị che thì đổi góc máy.
- Dựng theo hình dạng và vật liệu thật. Bo mép đúng tỉ lệ, thêm khớp và số lớp theo cấu tạo thực tế. Xem D.6.

### 5.6 Chuyển động
- Chất lỏng, khí: chuỗi giọt/cầu nhỏ (bán kính 7 đến 9 mm tỉ lệ thật) chạy theo đường ống, cách nhau 3 cm, 0,4 đến 0,55 m/s, có "đầu dòng" tiến dần.
- Tia phun: 6 giọt mỗi lỗ, cong nhẹ do trọng lực, chu kỳ 0,38 s.
- Vật quay: 2,6 rad/s (vật thứ hai quay ngược, nhanh hơn 15 %).
- Mực dâng/rút 2 đến 3 s. Bộ phận nóng sáng lên 0,8 s. Hơi bay lên, mờ dần.
- Tua nhanh (hậu quả theo thời gian): lớp bám dày dần, ô số tăng, có chữ "TUA NHANH" ở ô ý chính.

### 5.7 Máy quay
- Phối cảnh, góc nhìn dọc 32° (cận) đến 42° (toàn).
- Trong cảnh: đẩy chậm và lia nhẹ, nội suy smoothstep. Giữa cảnh: cắt thẳng. Xen toàn, trung, cận.
- Bộ phận ở đáy: đặt máy quay thấp hơn đáy, nhìn qua vỏ trong suốt.
- Vùng an toàn: vật chính trong y 700 đến 1700 px; phía trên dành cho tiêu đề, thẻ mục, phụ đề.
- Khung đầu và khung cuối dùng **cùng vị trí máy quay** để video lặp lại mượt khi nền tảng phát lại.

### 5.8 Tên kênh trên bề mặt vật (khẳng định bản quyền)

Tên kênh của bạn được **in lên một bề mặt có thật trong cảnh**, như logo nhỏ của hãng sản xuất trên đồ vật. (Dòng watermark trên khung hình là phần riêng, ở 5.9.) Nó phải **dễ thấy nhưng không lấn**: đủ to để đọc ngay ở cảnh trung, hơi mờ và hoà màu bề mặt nên không vướng mắt (sửa 13/12/2026 theo yêu cầu của chủ kênh: bản đầu có thẻ nền tối và chữ quá to; bản thứ hai quá bé và nằm ở góc khó thấy).

- **Lấy tên ở đâu:** trường `"channel"` trong `script.json`, đúng từng chữ hoa, chữ thường, dấu. Nếu chưa biết, AI phải hỏi (phần 1); không đoán, không dùng tên kênh tham khảo.
- **Đặt ở đâu, theo thứ tự ưu tiên:**
  1. Trên **vật chính**, ở mặt trước mà người xem nhìn thẳng vào trong cảnh toàn và trung, và **không nằm trên vỏ sẽ trong suốt**. Ví dụ: bảng điều khiển máy rửa bát hay máy giặt, mép trên cửa tủ lạnh, viền trước chậu rửa, thân ấm, đế quạt.
  2. Nếu vật chính không có mặt phẳng nào như vậy (giọt nước, khối mỡ, dòng điện…): trên một vật phụ gắn với vật chính trong cảnh, ví dụ nắp cống, hộp đựng, tờ lịch trên tường.
  3. Nếu 3 giây đầu không có vật chính, được thêm **một** chỗ in thứ hai trên một vật của cảnh mở đầu. Không quá 2 chỗ trong cả video.
- **Trông thế nào:** chỉ có chữ in thẳng lên bề mặt, **không thẻ nền, không khung, không viền mực**. Font Be Vietnam Pro 700, một dòng. Màu là một sắc của chính bề mặt đó (bề mặt sáng thì sẫm hơn, bề mặt tối thì nhạt hơn), độ đậm 60 đến 75 %, nên trông như chữ in hơi mờ. Chữ được tô 2 tông theo ánh sáng như bề mặt dưới nó, không phát sáng, không chuyển động riêng. Không đặt trên kính, vỏ trong suốt hay mặt cắt.
- **Cỡ:** chiều cao chữ cái hoa 18 đến 30 px ở cảnh trung, 10 đến 18 px ở cảnh toàn, cả dòng rộng 15 đến 25 % bề ngang khung hình và không quá 2/3 bề ngang mặt đặt nó.
- **Chỗ dễ thấy:** trên mặt lớn nhất, đục, quay về máy quay của vật chính, ở giữa hoặc phần trên giữa của mặt đó (như logo trên cửa tủ hay thân máy), không lệch vào góc. Trong khung hình nó nằm ở vùng y 500 đến 1500 px và không nằm dưới tiêu đề hay phụ đề; bị che thì dời chữ hoặc chỉnh góc máy toàn.
- **Không che:** tên kênh không bao giờ che bộ phận đang nói, phần cắt lớp, nước hay dòng chảy. Nhãn, ô số, phụ đề không đè lên tên kênh quá 1 câu liền.
- **Trong lời đọc và chữ trên hình:** không đọc tên kênh, không thêm thẻ tên kênh ở góc khung. Tên kênh xuất hiện ở đúng hai chỗ: in trên vật như trên, và một dòng watermark mờ (5.9). Thêm dòng nguồn cuối video nếu bạn muốn.
- **Trong mã:** `nameplate(TL.channel, bề_ngang, {surface, maxHeight})`, với `surface` là mã màu của mặt đặt chữ; mặc định độ đậm 0,7, chữ cao tối đa 4,5 cm. Hàm nằm trong `kit/web/toon.js` (D.3, bước 9); tuỳ chọn `plate` cũ không còn vẽ gì. Thiếu `"channel"` thì không vẽ gì và `render.mjs check` cảnh báo.

### 5.9 Watermark tên kênh trên khung hình

Ngoài tên in trên vật (5.8), có thêm **một dòng watermark chữ trắng mờ, đứng yên trên khung hình từ đầu tới cuối video** (thêm 13/12/2026 theo yêu cầu của chủ kênh). Hai thứ cùng có; watermark không thay chữ in trên vật.

- **Chữ:** đúng `"channel"`, viết như trong đó (không đổi sang chữ hoa).
- **Trông thế nào:** chữ trắng, Be Vietnam Pro SemiBold 44 (chữ hoa cao khoảng 32 px), một dòng, độ đậm 60 %, bóng đổ đen rất nhẹ (40 %, nhoè 6 px) để đọc được trên nền sáng. Không thẻ nền, không khung, không viền mực, không chuyển động.
- **Đặt ở đâu:** giữa theo chiều ngang, chân chữ ở y 1640 (khoảng 85 % chiều cao khung): dưới vật chính và phụ đề, trên dải nguồn cuối (y 1740). Hiện từ khung đầu, mờ đi cùng cảnh ở 0,5 s cuối.
- **Không che:** nó nằm dưới mọi lớp chữ khác; không xếp nhãn hay ô số đè lên nó quá 1 câu liền.
- **Trong mã:** `overlay.js` tự vẽ bằng `watermark(c, TL.channel)` trong `drawOnscreen`; `scene.js` không cần làm gì. Thiếu `"channel"` thì không vẽ.

---

## 6. Chữ trên hình (vẽ bằng Canvas trong cùng trang Three.js, đè lên hình 3D)

Chế độ MV có lớp chữ riêng trong [kit/web/kids/index.js](kit/web/kids/index.js) cho dòng lời, karaoke và chữ nhấn. Tên kênh chỉ xuất hiện ở watermark mờ dưới khung 16:9, không in lên áo hay đạo cụ. [cast.js](kit/web/kids/cast.js) tạo nhân vật, [sets.js](kit/web/kids/sets.js) cung cấp bối cảnh và [paint.js](kit/web/kids/paint.js) tạo vật liệu minh họa. Cấu hình theo [docs/kids-mv.md](docs/kids-mv.md).

Với model đã nhập qua [Free 3D](docs/free3d.md), kiểm tra nhãn và tên kênh ở đúng góc quay sau khi bật vật liệu PBR. Tránh để phản sáng che mất nội dung. Trường `clip` chọn chuyển động có sẵn, `userData.seek(t)` đồng bộ tư thế với thời gian cảnh.

Khi đặt nhãn lên model GLB hoặc cụm dùng `M.explode`, dùng `anchors = { hub: M.anchor(node, [0, .02, 0]) }` để ghim nhãn tại điểm trong hệ trục của bộ phận. Bộ vẽ tự tính vị trí thế giới sau chuyển động, kể cả khi cụm cha quay. Với điểm cố định, vẫn dùng mảng tọa độ thế giới. Kiểm tra nhãn không bị che khi cụm đang di chuyển. Cách dùng `M.span`, `M.shellArc`, `M.loft`, `M.surface` và `model()` ở [docs/modeling.md](docs/modeling.md).

Font **Be Vietnam Pro** (OFL): ExtraBold cho mọi chữ, SemiBold cho ghi chú nhỏ. Chữ nhãn IN HOA, đủ dấu.

| Thành phần | Thông số |
|---|---|
| **Tiêu đề mở đầu** | 2 dòng ở y 230 và 330, cỡ 76, chữ trắng viền #2A2C36 dày 14 px. Từ khoá dòng 2 trong ô vàng #FFD34D bo góc 16, viền 4 px, chữ tối; ô kéo ra trong 0,5 s. **Hiện ngay từ khung 0**, giữ tới hết câu 2. |
| **Phụ đề karaoke** | Giữa, chân chữ y 640, cỡ 92, cách chữ 26 px. Đã đọc trắng, sắp đọc xám #B8BEC7, viền tối 16 px. Mỗi lần 1 đến 3 tiếng, ngắt ở dấu câu. Nhóm mới bật 90 % → 100 % trong 0,18 s. Không hiện dấu câu. |
| **Nhãn bộ phận** | Viên thuốc trắng, cao 54, chữ cỡ 30 tối, viền 3,5 px. Đường chỉ dẫn 3 px, chấm đầu trắng viền tối bán kính 8. Bật có nảy (vượt 18 %) 0,35 s, mờ ra 0,3 s. Hiện đúng lúc nhắc tên, giữ 2 đến 3 s. Neo theo toạ độ 3D chiếu lên màn hình. |
| **Thẻ mục** | Viên thuốc #3D7FE0 ở x 56, y 220, cao 62, viền 3,5 px, chấm trắng bên trái, chữ trắng cỡ 32, trượt vào từ trái 60 px. Dạng "1 · TÊN PHẦN". |
| **Ô số / ô ý chính** | Bo góc 18, nền #2A2C36 chữ trắng (hoặc nền vàng chữ tối cho con số chính), cỡ 36 đến 48, viền 3,5 px. Ô ý chính ở y 1760. Con số neo cạnh vật. |
| **Thẻ câu đố** (mới) | 2 hoặc 3 viên thuốc trắng xếp dọc, giữa màn hình, bắt đầu y 760, cao 84, rộng tối đa 880, cách nhau 24, viền 3,5 px. Bên trái mỗi viên là hình tròn #3D7FE0 bán kính 30 chứa chữ A/B/C trắng cỡ 34; chữ lựa chọn cỡ 40. Trượt vào lần lượt cách nhau 0,15 s. Khi giải: viên đúng chuyển nền #43B97F chữ trắng và phóng 106 %; viên sai mờ còn 40 %. Trong lúc thẻ câu đố hiện, không có nhãn bộ phận. |
| **Đếm ngược** (mới) | Vòng tròn bán kính 46 ở x 960, y 250, viền vàng #FFD34D dày 8 px chạy hết vòng trong 1 s, số 3-2-1 trắng cỡ 52 viền tối ở giữa. |
| **Thẻ ngộ nhận + tem** (mới) | Thẻ trắng bo góc 18 ở y 1500, chữ tối cỡ 38 trong ngoặc kép. Tem: chữ nhật bo góc 12, nghiêng -8°, nền #E2504A ("SAI") hoặc #43B97F ("ĐÚNG"), chữ trắng cỡ 64, viền tối 5 px, đặt chồng góc phải thẻ; bật từ 130 % xuống 100 % trong 0,25 s. |
| **Ô "?"** (mới) | Như ô số, nền vàng, chữ "?" cỡ 60; khi lật, xoay quanh trục dọc 0,3 s thành con số thật. |
| **Cảnh tưởng tượng** | "GIẢ SỬ" trong ô ý chính. Không vẽ dòng ghi chú "bố trí bên trong chỉ minh hoạ" lên hình. |
| **Ghi chú nguồn cuối** | Dải tối 60 % ở y 1740 đến 1920, 2 dòng SemiBold 30 chữ trắng: "Nguồn: …" (tên tổ chức, không đường dẫn dài). |

Quy tắc: phụ đề ở y 560 đến 680, nhãn đặt ở y > 720 hoặc lệch ngang; không quá 2 nhãn cùng lúc; không nhãn hay ô trống chữ; không đặt câu dài lên hình ngoài phụ đề (lời đã nói thì hình chỉ ghi tên và số).

---

## 7. Âm thanh (cố định cho cả bộ)

### 7.1 Giọng đọc
- VieNeu-TTS v3 Turbo, preset **"Hải Đăng"** (nam, Bắc, tự nhiên), 48 kHz, ONNX trên CPU. Tốc độ đo được trên một video thử 88 giây: **4,5 tiếng/giây**.
- Đọc từng câu thành một file. Cắt lặng ngưỡng 0,01, giữ 10 ms trước, 25 ms sau. Chuẩn hoá đỉnh 0,80.
- Câu hỏi và câu đùa: viết sao cho giọng tự lên giọng (kết bằng "?", "…nhỉ?", "đấy"). Không chèn ký hiệu cảm xúc vào văn bản.
- Dự phòng khi không tải được model: giọng nữ Piper vi_VN-vais1000-medium qua sherpa-onnx 1.13.8, tốc độ 0,88. Không dùng vi_VN-25hours_single-low (mất dấu thanh).

### 7.2 Nhạc và tiếng động (tự tổng hợp, không dùng nhạc có bản quyền)
- Nhạc: hợp âm C–G–Am–F, 96 bpm, pad và nốt gảy. Nhỏ hơn giọng 18 đến 20 dB, hạ thêm 55 % khi có giọng (cửa sổ 0,25 s). Mờ vào 0,3 s (không 1,5 s, vì video vào thẳng móc câu), mờ ra 2,5 s. Giọng và nhạc cùng có mặt ngay từ đầu.
- Tiếng động theo vật: nước (nhiễu lọc dải 400 đến 3000 Hz), bơm/mô tơ (ù 100/200 Hz), "tách" khi van/công tắc bật.
- Tiếng động cho thiết bị giữ chân (mới):

| Lúc | Tiếng | Cách tổng hợp |
|---|---|---|
| Cắt cảnh lớn, thẻ mục trượt vào | vút ngắn | nhiễu trắng lọc dải quét 800 → 4000 Hz trong 0,25 s, −18 dB |
| Nhãn, thẻ câu đố bật lên | "pốp" | sin 600 Hz giảm nhanh về 300 Hz, 60 ms |
| Đếm ngược | tích | xung 1,2 kHz 15 ms mỗi giây, nhạc nền hạ còn −30 dB trong lúc đếm |
| Đáp án đúng, tem ĐÚNG | "ding" | sin 880 + 1320 Hz, tắt dần 0,6 s |
| Tem SAI | "bùm" thấp | sin 110 Hz + nhiễu, 0,2 s |
| Đóng băng hài | đĩa xước | nhiễu lọc dải quét 3000 → 300 Hz trong 0,3 s, nhạc dừng hẳn 0,4 s |
| Con số lật ra | "xoẹt" + ding nhẹ | như vút ngắn rồi ding −6 dB |

- Tiếng động không lấn giọng: mọi tiếng hiệu ứng ≤ −12 dB so với giọng. Tổng 48 kHz stereo, đỉnh ≤ 0,95.

---

## 8. Không sao chép, không vi phạm

- Học phong cách (nhịp, bố cục, cách kể) của kênh tham khảo, **không chép**: logo, tên kênh, thẻ tên kênh, watermark, nhạc, giọng, ảnh bìa, kịch bản nguyên văn, hình hay cảnh quay.
- Không đăng lại hay ghép đoạn video của người khác. Meta hạ phân phối nội dung đăng lại không phải tự làm, và trang hướng dẫn Reels khuyên tránh watermark và font của bên thứ ba.
- Không nhãn hiệu của hãng nào trên vật. Chỉ được in **tên kênh của chính bạn** theo 5.8. Không dùng tên hãng trong lời đọc, trừ khi chủ đề bắt buộc và có nguồn.
- Font, model giọng, model nhận dạng giọng: chỉ dùng loại có giấy phép cho phép (Be Vietnam Pro OFL; VieNeu, Piper, Whisper theo giấy phép của từng dự án).
- Không đưa vào Git: giọng đọc, video, model, dữ liệu dự án.
- AI không tự đăng bài, không gửi file ra ngoài. Đăng là việc của bạn.

---

## 9. Kiểm tra trước khi giao

### 9.1 Kiểm tra giữ chân người xem (chấm từng mục, ghi giây)
1. Khung 0 đã có vật chính, tiêu đề và chuyển động; không màn đen.
2. Câu 1 ≤ 11 tiếng, đọc xong trước giây 3, tạo khoảng trống thông tin cụ thể.
3. Tiêu đề trên hình, câu 1 và chữ ảnh bìa nói cùng một điều.
4. Lời hứa ở câu 2 hoặc 3 được trả ở phần kết (ghi id câu trả lời).
5. Cắt lớp trước giây 10.
6. Bất ngờ thứ nhất trước giây 20.
7. Liệt kê các móc lại kèm giây; không khoảng nào giữa hai móc lại dài hơn 15 s.
8. Có câu đố với 2 đến 3 lựa chọn, dừng 3 s, giải bằng cơ chế trong video; mỗi lựa chọn sai đều sai theo nguồn.
9. Câu hỏi lõi được trả lời trọn ở 75 đến 90 % thời lượng, không sớm hơn.
10. Hài hước: 1 đến 2 gag, gắn với nội dung, không chê bai ai.
11. Không câu nào dài quá 25 tiếng; không đoạn nào quá 15 s chỉ liệt kê bộ phận.
12. Tổng lời đọc 70 đến 78 % thời lượng.
13. Sau câu trả lời lõi tối đa 2 câu. Khung cuối khớp khung đầu; câu cuối nối về câu 1; không "cảm ơn đã xem".
14. Đọc thử to cả kịch bản: câu nào nghe như sách giáo khoa thì viết lại.

### 9.2 Kiểm tra sự thật
15. Mỗi con số, kỷ lục, cơ chế trong lời đọc và trên hình đều có dòng trong FACTS.md (ghi id câu).
16. Mức chắc chắn trong lời đọc khớp với nguồn; đổi đơn vị và làm tròn có ghi.
17. Mỗi ngộ nhận đều có tem SAI và câu bác ngay sau.
18. Không có lời khuyên nguy hiểm; mẹo cuối an toàn.
19. Giật gân không vượt quá sự thật; tiêu đề không câu kéo.

### 9.3 Kiểm tra hình, chữ, tiếng, file
20. 3 ảnh tĩnh được duyệt trước khi render cả video.
21. Không ô trống: mọi nhãn, ô số, màn hình đều có nội dung.
22. Không che: bộ phận đang nói thấy rõ, đầu chỉ dẫn chạm đúng bộ phận.
23. Chữ không đè nhau (phụ đề, nhãn, thẻ mục, ô ý chính, thẻ câu đố). Kiểm tra ảnh tĩnh ở giữa mỗi câu.
24. Viền và màu: không ống, lưới đen đặc; chất lỏng đọc đúng màu.
24a. Model: qua danh sách kiểm ở D.6 (cạnh bo, đường mực bên trong, chi tiết riêng cho bộ phận có nhãn, ống uốn cong, cắt lớp không phủ xám).
25. Nhãn hiện đúng lúc nhắc tên; karaoke khớp tiếng.
26. Lời đọc qua nhận dạng giọng nói (Whisper small, tiếng Việt), câu lỗi trên 15 % thì nghe lại và sửa.
27. Âm thanh: giọng rõ, nhạc và tiếng động không lấn, đỉnh ≤ 0,95.
28. File: H.264 + AAC, 1080×1920, 30 fps, độ dài khớp dòng thời gian (ffprobe).
29. Bản quyền: không logo, watermark, nhạc, hình của kênh khác; vật không nhãn hiệu của hãng.
30. Tên kênh: đúng từng chữ với `"channel"`, in thẳng lên mặt lớn, đục, quay về máy quay của vật chính (hoặc chỗ thay thế ở 5.8), không thẻ nền, hơi mờ (60 đến 75 %), chữ hoa 18 đến 30 px ở cảnh trung và cả dòng 15 đến 25 % bề ngang khung; đọc được ngay ở cảnh trung; không nằm dưới tiêu đề hay phụ đề; không nằm trên kính hay vỏ trong suốt; không che bộ phận đang nói hay phần cắt lớp; không có thẻ tên kênh ở góc khung.
30b. Watermark tên kênh (5.9): đúng `"channel"`, chữ trắng mờ 60 %, bóng nhẹ, không thẻ nền, giữa theo chiều ngang ở y 1640, có từ khung đầu tới cuối video.

---

## 10. Dành cho AI có shell (Claude Code, Codex…) đã clone repo

### 10.1 Các bước
1. Đọc `AGENTS.md`, file này và 2 ví dụ trong `examples/`. Làm trong một thư mục mới cho chủ đề: `python3 tools/new_video.py <slug>` (tên không dấu, nối bằng gạch), rồi `cd videos/<slug>`. Không sửa `examples/` hay video khác.
2. Tìm và đọc nguồn (WebSearch/WebFetch), viết FACTS.md. Không đủ nguồn cho một ý thì bỏ ý đó.
3. Nếu chưa biết tên kênh (phần 0 trống, người dùng chưa từng nói), hỏi người dùng rồi chờ. Viết 3 phương án góc kể, chọn 1, viết kịch bản và `script.json` (10.2). Chạy `python3 ../../tools/estimate.py script.json`: nó ước lượng mốc giây từng câu (4,5 tiếng/giây, cùng khoảng lặng như `timeline.py`) và kiểm câu 1, giây nhìn vào bên trong, vị trí câu đố, khoảng dài nhất giữa hai móc lại, tỉ lệ lời đọc, vị trí câu trả lời lõi. Sửa kịch bản tới khi đạt hết và độ dài lệch không quá 10 %. `python3 ../../tools/tables.py script.json` in sẵn bảng kịch bản và bảng chữ trên hình dạng Markdown.
4. Chấm phần 9.1 và 9.2 trên kịch bản. Gửi kịch bản và bảng nhịp cho người dùng nếu họ muốn duyệt nội dung trước.
5. Cài đặt (D.4), chạy `node ../../kit/render.mjs check` (thêm `--gpu` nếu có card). Đọc lời bằng `python3 ../../kit/tts_vieneu.py script.json voice`, chạy lại `python3 ../../tools/estimate.py script.json --dur voice/dur.json` với độ dài thật, rồi `python3 ../../kit/timeline.py`.
6. Sửa `scene.js` trong thư mục video (đã chép từ `kit/scene_template.js`), thay phần `OBJECT` theo D.3. Chỉ dùng Three.js; không đổi sang công cụ 3D khác. Không sửa `kit/web/toon.js` và `kit/web/overlay.js` cho riêng một video; cần thành phần chữ mới thì thêm vào `overlay.js` và ghi vào phần 6 để cả bộ dùng chung.
7. Xuất 3 ảnh tĩnh bằng `node ../../kit/render.mjs still <giây> <file.png>` (khung 0, một cận cảnh, một cảnh rộng cắt lớp), gửi duyệt, chờ đồng ý rồi mới render cả video.
8. `sh ../../kit/build.sh ten-video.mp4` (thêm `GPU=1` phía trước nếu có card): dựng hình bằng Node, trộn tiếng (`kit/mix.py`), ghép MP4. Chạy phần 9.3, báo kết quả kèm các mục chưa kiểm được.

### 10.2 Mẫu script.json
`kit/timeline.py` đọc `id`, `scene`, `text`, `hold`, cùng `title`, `end_note` và `channel` (tên kênh in trên vật, 5.8); lời bắt đầu ở 0,4 s. `scene.js` (từ `kit/scene_template.js`) và `kit/web/camera.js` đọc thêm `beat`, `shot` và `state`. `kit/web/overlay.js` đọc `onscreen`, `kit/mix.py` đọc `onscreen`, `device` và `sfx`.

```json
{
  "title": "Dòng 1 tiêu đề | dòng 2 có [từ khoá]",
  "channel": "{{TÊN KÊNH}}",
  "core_question": "{{CÂU HỎI LÕI}}",
  "end_note": "Nguồn: …",
  "lines": [
    {"id": "L01", "scene": "hook", "beat": "moc-cau", "device": ["cau-do-dat-cuoc"],
     "text": "Lời đọc, số viết bằng chữ.", "hold": 0,
     "onscreen": [{"type": "title"}, {"type": "number", "text": "4 °C", "anchor": "nhiet-ke"}],
     "facts": ["F1"]},
    {"id": "L06", "scene": "quiz", "beat": "cau-do", "device": ["cau-do-abc"],
     "text": "…Bạn chọn gì?", "hold": 3.0,
     "onscreen": [{"type": "quiz", "options": ["A. MÁT HƠN", "B. NÓNG HƠN", "C. KHÔNG ĐỔI"], "answer": "B"}, {"type": "countdown", "s": 3}]}
  ]
}
```

Giá trị `type` trong `onscreen`: `title`, `section` (thẻ mục), `label` (nhãn bộ phận), `number` (ô số), `idea` (ô ý chính), `quiz`, `quiz_reveal`, `countdown`, `myth` (thẻ ngộ nhận, kèm `stamp`: `SAI` hoặc `ĐÚNG`), `mystery` (ô "?" lật ra `text`), `note` ("GIẢ SỬ", "TUA NHANH").

Trường thêm, không bắt buộc:
- Trong mỗi mục `onscreen`:
  - `at`: số giây sau khi câu bắt đầu thì mục hiện ra.
  - `until`: id của câu mà mục được giữ tới hết câu đó.
  - `anchor`: tên điểm neo trong `ANCHORS`. Hoặc dùng `x`, `y`: toạ độ màn hình.
  - `off`: `[dx, dy]` vị trí nhãn so với điểm neo.
  - `style`: `yellow` hoặc `dark` cho ô số.
  - `stamp_at`: số giây trước khi tem hiện ra.
  - `flip_at`: số giây trước khi ô "?" lật ra.
- Ở mức câu:
  - `shot`: `wide`, `medium`, `close` hoặc `low`.
  - `state`: ví dụ `{"flow": 1, "hot": 1, "spin": 0}`. Giá trị đổi dần trong 0,6 s và giữ cho tới khi câu khác đổi.
  - `sfx`: ví dụ `[{"type": "ding", "at": 0.2}]`. Loại tiếng: `ding`, `pop`, `whoosh`, `tick`, `thud`, `scratch`.

Mục `title` chỉ đặt ở câu 1. Trong `end_note`, dùng `|` nếu muốn tự chia 2 dòng; không có `|` thì mã tự ngắt dòng.

### 10.3 Công cụ và cài đặt
Xem phần D: quy trình (D.2), dựng vật mới (D.3), cài đặt, CPU hay card đồ hoạ, và giọng đọc (D.4). Bộ dựng mặc định không cần trình duyệt. Nếu một bước cài bị chặn, dừng và báo người dùng đúng bước bị chặn (D.4); không tìm đường khác. Bộ mã Three.js đã dựng thử ảnh tĩnh và cả hình một video 95 s trên CPU; với vật mới vẫn phải xuất 3 ảnh mẫu và so với phần 5 trước khi dựng cả video.

---

## 11. Nguồn nghiên cứu (đọc ngày 13/12/2026)

Cách đọc: số liệu của nền tảng (Meta, TikTok) phần lớn đo trên **quảng cáo** và là tương quan, không phải thí nghiệm; dùng làm hướng, không hứa kết quả. Nghiên cứu học tập đo việc hiểu và nhớ, không đo lượt xem.

| Luật trong file | Nguồn và điều nguồn nói |
|---|---|
| 3.1.1, 3.1.8 | [YouTube Help, "Measure key moments for audience retention"](https://support.google.com/youtube/answer/9314415?hl=en): chỉ số "Intro" là tỉ lệ người còn xem sau 30 giây đầu; xem "dips" để biết chỗ người xem bỏ đi; nếu "top moments" nằm muộn, nên đưa nội dung hấp dẫn lên sớm hơn. |
| 3.1.1 | [Social Media Today, 02/12/2025, dẫn nghiên cứu của Meta và Toluna](https://www.socialmediatoday.com/news/meta-shares-reels-tips-for-marketers/806808/): quảng cáo Reels có móc câu bằng cả hình và tiếng có khả năng lọt nhóm 20 % tốt nhất cao gấp 1,5 lần; kết hợp lời nói và nhạc gấp 2,0 lần. |
| 3.3, 8 | [Facebook for Creators, Reels best practices](https://creators.facebook.com/reels-best-practices-tips-tricks): reel phổ biến có mở, thân, kết rõ hoặc có móc câu hay điểm "trả thưởng" như tiết lộ, câu chốt, cú lật; tránh watermark và font của bên thứ ba; tránh nội dung câu kéo. |
| 8 | [Meta Newsroom, 03/2026, "Rewarding Original Creators on Facebook"](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/.): nội dung đăng lại không phải tự làm bị hạ ưu tiên ở Feed và Reels. |
| 3.1.1, 3.3 | [TikTok, Creative Codes (05/2023)](https://www.tiktok.com/business/library/Creative_Codes_May_2023.pdf), số liệu Marketing Science trên quảng cáo: 90 % tác động ghi nhớ quảng cáo nằm trong 6 giây đầu; hồi hộp sớm trong câu chuyện tăng 16 % thời gian xem; yếu tố bất ngờ liên quan tỉ lệ xem hết cao gấp 1,7 lần. |
| 3.1.1, 6 | [TikTok Newsroom, 22/10/2025](https://newsroom.tiktok.com/scroll-stopping-tips-from-top-tiktok-creators?lang=en-GB): nhà sáng tạo khuyên mở bằng móc câu, không vòng vo, và dùng phụ đề. |
| 3.1.2, 3.1.6 | Loewenstein (1994), "The Psychology of Curiosity", Psychological Bulletin; tóm tắt và mở rộng tại [Golman và Loewenstein, CMU](https://www.cmu.edu/dietrich/sds/docs/golman/golman_loewenstein_curiosity.pdf): tò mò sinh ra khi người ta nhận ra một khoảng trống trong điều mình biết. |
| 3.1.2, 3.1.7 | [Gruber, Gelman, Ranganath (2014), Neuron 84(2)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4252494): câu trả lời cho câu hỏi gây tò mò được nhớ tốt hơn (70,6 % so với 54,1 %), và vẫn hơn sau một ngày. |
| 3.1.6 | [Ghibellini và Meier (2025), Humanities and Social Sciences Communications](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html): phân tích gộp không thấy lợi thế ghi nhớ việc dang dở ("hiệu ứng Zeigarnik"), nhưng có xu hướng muốn quay lại hoàn thành. Vì vậy file này dựa vào khoảng trống tò mò, không dựa vào "Zeigarnik". |
| 2.1.8, 3.3 | [Muller và Sharma (2007)](https://openjournals.library.sydney.edu.au/IISME/article/view/6345): nêu ngộ nhận phổ biến rồi giải giúp người học vượt qua ngộ nhận. [Kulgemeyer và Wittwer (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8932681/): video giải thích dựa trên ngộ nhận làm người xem hiểu sai nhiều hơn mà vẫn tự tin như nhóm xem video đúng. |
| 3.1.7 | [SERC Carleton, "The Prediction Step"](https://serc.carleton.edu/sp/library/demonstrations/predict.html), dẫn Crouch (2004): người học đoán kết quả trước khi xem thí nghiệm hiểu tốt hơn rõ rệt. |
| 3.1.9 | [Zhou và Lee (2025), Frontiers in Psychology](https://pmc.ncbi.nlm.nih.gov/articles/PMC11814177/): hài hước gắn với nội dung giúp học tốt nhất; hài không liên quan cho kết quả lẫn lộn; hài công kích gây hại. |
| 3.1.10, 3.1.12, 6 | [Mayer (2023), Research-based principles for designing multimedia instruction](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf): bỏ chi tiết thừa (coherence), làm nổi điều chính (signaling), nhãn đặt cạnh hình (spatial contiguity), lời nói cùng lúc với hình (temporal contiguity), giọng trò chuyện (personalization). |
| 3.1.11, 4.3 | [Guo, Kim, Rubin (2014), Learning at Scale](https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf): độ dài là yếu tố mạnh nhất; người xem gắn bó hơn khi người nói nhanh và nhiệt tình. |
| D.6 | [three.js forum, "How to render full outlines as a post process"](https://discourse.threejs.org/t/how-to-render-full-outlines-as-a-post-process-tutorial/22674): viền theo pháp tuyến và độ sâu bắt được nếp gấp bên trong mà inverted hull bỏ sót, đổi lại cần thêm lượt vẽ và chỉnh ngưỡng. [Arc System Works, "Guilty Gear Toon Line Control Techniques"](https://docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng): viền inverted hull đi theo hình khối, đường bên trong do mảnh và lưới quyết định. |
| D.6 | [80.lv, Dylan Mellott, triết lý 3D stylized](https://80.lv/articles/001agt-stylized-3d-art-philosophy-from-dylan-mellott): đường bao, ngôn ngữ hình khối và phóng đại có chủ đích làm đồ stylized đọc rõ. [three.js, RoundedBoxGeometry](https://threejs.org/docs/pages/RoundedBoxGeometry.html): hộp bo cạnh có sẵn trong addons. |
| D.6 | [Poly Haven, License](https://polyhaven.com/license) và [Kenney, Support](https://kenney.nl/support): tài nguyên của hai nơi là CC0; vẫn đọc giấy phép từng gói trước khi dùng. |
| 3.2, 4.3 | Quan sát riêng của tác giả (13/12/2026) trên các reel giải thích 3D về đồ gia dụng có nhiều lượt xem: hay dùng móc so sánh, phá ngộ nhận, "bên trong có gì", dài khoảng 2 đến 3 phút. Không phải nghiên cứu, chỉ để định hướng. |
