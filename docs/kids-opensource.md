# Thư viện làm hoạt hình 2D bằng mã cho MV thiếu nhi

**Khuyến nghị cho CreorKit** — Giữ Three.js và thêm chế độ `kids_mv`. Dùng máy quay trực giao để các mảng hình trông như tranh vẽ. Mỗi nhân vật có các bộ phận nối tại khớp, một số góc nhìn vẽ riêng và thư viện động tác theo nhịp. Cách này tận dụng bộ dựng từng khung trong Node, cho Claude Code hoặc Codex chỉnh bằng tệp văn bản và giữ nguyên chế độ thuyết minh.

Nghiên cứu dựa trên mã ở `c5d9fc3` và tài liệu của nhà phát triển. Các phương án khác Three.js chỉ được so sánh qua tài liệu, chưa cài hay đo hiệu năng. Phiên bản triển khai dùng [kit/web/kids](../kit/web/kids/) với khớp nhóm và các lớp minh họa. Theo [hướng dẫn sử dụng](kids-mv.md) để biết chính xác tính năng hiện có.

## Tiêu chí quyết định

Một nhân vật cần bước mà chân trụ đứng yên, nhìn về phía bạn diễn, chạm đúng đạo cụ và đổi nét mặt ở cảnh cận. Đoạn điệp khúc cần dùng lại được khi thay nhân vật hoặc đổi nhịp. Về kỹ thuật, dựng thẳng khung 450 phải cho cùng tư thế như chạy từ khung 0 đến 450. Đây là điều kiện để xem ảnh thử và chia việc cho nhiều tiến trình trong [build.sh](../kit/build.sh).

## So sánh công cụ

| Công cụ và điều kiện sử dụng | Khả năng làm nhân vật | Đến thẳng một khung, dùng với Node và tự động hóa | Đề xuất |
|---|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js) · MIT, đã có trong kit | [Group](https://threejs.org/docs/pages/Group.html) làm khớp. [Shape](https://threejs.org/docs/pages/Shape.html) tạo đường cong. [SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html) cho phép xương làm biến dạng lưới đã gán trọng số. | Tính tư thế trực tiếp từ giây hoặc dùng [AnimationMixer.setTime](https://threejs.org/docs/pages/AnimationMixer.html) cho clip đơn. Agent có thể sửa đường nét, điểm khớp, tư thế và lịch diễn trong JS/JSON. | **Chọn cho bản đầu.** Phải tự thiết kế tư thế và cách phối hợp động tác. |
| [PixiJS](https://github.com/pixijs/pixijs) · MIT | [Container](https://pixijs.com/8.x/guides/components/scene-objects/container) cho phép ghép bộ phận, [Graphics](https://pixijs.com/8.x/guides/components/scene-objects/graphics) hỗ trợ vẽ hình, mặt nạ và kết cấu. Cần thêm logic xương và bám điểm chạm. | Agent viết JS trực tiếp. Có thể dừng [Ticker](https://pixijs.com/8.x/guides/components/ticker) và áp tư thế theo thời gian. [Node cần bộ chuyển đổi môi trường](https://pixijs.com/8.x/guides/concepts/environments) và phải kiểm tra lại đường xuất pixel. | Chỉ cân nhắc nếu sau này mở rộng ngoài Three.js và phép thử thực tế cho thấy lợi ích. |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) · MIT | Viết cảnh bằng TypeScript, có xem trước và [mốc thời gian kéo chỉnh được](https://motioncanvas.io/docs/time-events/). Thích hợp làm chữ và động tác theo lời. Phần khớp nhân vật vẫn cần thiết kế. | [Player.requestSeek](https://motioncanvas.io/api/core/app/Player/) nhận yêu cầu chuyển khung. [Xuất một khoảng khung](https://motioncanvas.io/docs/rendering/) được. Cần kiểm chứng chi phí tua lại với cảnh viết tuần tự và tích hợp môi trường của trình biên tập. | Học cách đặt tên mốc và sửa thời gian mà không đổi mã động tác. |
| [DragonBonesJS](https://github.com/DragonBones/DragonBonesJS) · runtime MIT | Phát hoạt hình xương 2D, có nhánh tích hợp PixiJS. Cần dữ liệu xương, vùng ảnh và chuyển động tương thích. | Có [gotoAndStopByTime](https://github.com/DragonBones/DragonBonesJS/blob/master/DragonBones/src/dragonBones/animation/Animation.ts). Agent có thể điều khiển clip. Chưa xác nhận trình biên tập miễn phí chạy cục bộ, tương thích PixiJS 8 hoặc cầu nối Three.js hiện tại. | Phương án thay Spine đáng thử nếu có sẵn bộ nhân vật đúng định dạng và được phép dùng. |
| [Inochi Creator](https://github.com/Inochi2D/inochi-creator) và [Inochi2D SDK](https://github.com/Inochi2D/inochi2d) · BSD-2-Clause | Công cụ tạo khớp cho nhân vật 2D. Hợp với nghệ sĩ chỉnh biến dạng trực quan. | SDK chính viết bằng D. Cần xác minh cầu nối JS, cách điều khiển tham số và kết quả khi tua ngược trước khi tích hợp Node. | Tham khảo cách chia lớp và điều khiển biểu cảm. Chưa chọn làm phụ thuộc. |
| [Lottie Web](https://github.com/airbnb/lottie-web) · MIT | Phát hoạt hình JSON có sẵn. Hữu ích cho hiệu ứng như ngôi sao, nốt nhạc, chữ bật lên. | Có `goToAndStop(frame, true)`. Phải kiểm tra môi trường Canvas hoặc DOM khi chạy trong Node. Agent dễ thay mốc phát. Việc biên soạn nhân vật phức tạp trực tiếp bằng JSON khó duy trì. | Chỉ xét hiệu ứng phụ có nguồn phù hợp, không yêu cầu After Effects trả phí. |

### Hai công cụ cần phân biệt giấy phép

- **Rive** có [runtime web MIT](https://github.com/rive-app/rive-wasm). [Bảng gói của Rive](https://rive.app/pricing) ghi gói Free cho phép biên dịch cục bộ bằng CLI với agent của người dùng và xuất tệp `.riv` có màn hình giới thiệu. Điều kiện này cần tính riêng với giấy phép runtime. [API cấp thấp](https://rive.app/docs/runtimes/web/low-level-api-usage) cho phép điều khiển vòng lặp JS/WASM bằng bước thời gian. Khi dùng máy trạng thái, phải kiểm tra khả năng tái tạo cùng trạng thái khi dựng từ giữa bài. Chưa xác minh hành vi màn hình giới thiệu trong quy trình xuất phim ngoại tuyến.
- **Spine** có mã nguồn runtime công khai kèm [thỏa thuận riêng](https://esotericsoftware.com/spine-runtimes-license) với các điều kiện liên quan tới giấy phép trình biên tập và phân phối. [Trình biên tập có phí](https://esotericsoftware.com/spine-purchase). Loại khỏi phương án miễn phí mặc định.

Khi thêm phụ thuộc, kiểm tra giấy phép của đúng phiên bản và lưu thông báo bản quyền cần thiết. Ảnh, nhân vật, phông chữ và động tác có nguồn riêng. Ghi nguồn và điều kiện sử dụng cho từng tài sản. Các liên kết trên dẫn đến phần mềm, không cấp quyền dùng hình ảnh trong video tham khảo.

## Cách triển khai trong kit

### 1. Dựng hình như tranh vẽ

Trong [render.mjs](../kit/render.mjs) và [main.js](../kit/web/main.js), tạo [OrthographicCamera](https://threejs.org/docs/pages/OrthographicCamera.html) cho MV và dùng kích thước từ timeline. Khi lia máy, cho từng lớp nền dịch với hệ số riêng để tạo chiều sâu. Dùng [ShapeGeometry](https://threejs.org/docs/pages/ShapeGeometry.html) cho mảng màu và [MeshBasicMaterial](https://threejs.org/docs/pages/MeshBasicMaterial.html) cho bề mặt không chịu ánh đèn. Tắt [studioPass](../kit/web/studio.js) ở nhánh này vì phép tính độ sâu của nó dựa trên camera phối cảnh.

Quy định thứ tự vẽ của các lớp, kể cả khi tay phải đi từ sau ra trước thân. Kiểm tra riêng mảng trong suốt, vật che một phần người, đường viền và màu xuất ra. Nếu dùng [SVGLoader](https://threejs.org/docs/pages/SVGLoader.html), thử đọc đúng tập tính năng SVG cần dùng trong Node trước. Có thể bắt đầu bằng danh sách đoạn Bézier trong JS để tránh phụ thuộc vào bộ phân tích SVG.

### 2. Nhân vật và chuyển động dùng lại được

| Tệp đề xuất | Nội dung để Claude Code hoặc Codex chỉnh |
|---|---|
| `character.json` | Tỉ lệ chuẩn, tên bộ phận, khớp cha, tọa độ tâm xoay, thứ tự lớp, giới hạn góc và điểm chạm của từng bàn tay, bàn chân. |
| `poses.json` | Tư thế nghỉ, chuẩn bị, chạm, thu về. Các hình thay thế cho góc nhìn nghiêng, ba phần tư, bàn tay, mắt và khẩu hình. |
| `motions.json` | Mỗi động tác dài bao nhiêu phách, các tư thế theo pha, khoảng chân trụ, điểm nhấn và cách nối vòng. |
| `cues.json` | Mốc nhạc theo giây, đoạn nào ai diễn động tác gì, hướng nhìn, điểm đích chung, cỡ cảnh và chữ nếu có. |

Tách dữ liệu dùng lại khỏi lịch của từng bài. Chẳng hạn khi hai bạn vỗ tay nhau, đặt một điểm chạm chung. Tính cổ tay theo vị trí vai và độ dài hai đoạn tay, giữ hướng gập khuỷu ổn định. Nếu tay với không tới, đổi vị trí thân hoặc báo lỗi bố cục. Khi chuyển sang cảnh cận, thay hình bàn tay tương ứng và giữ nguyên điểm chạm. Bài sau có thể dùng lại cùng động tác bằng cách thay mốc nhạc.

Để có chuyển động mềm ở tai hay đuôi, bắt đầu bằng các tư thế trễ pha có chủ đích. Chỉ thêm lưới có xương nếu biến dạng tại khớp lộ rõ ở cảnh cận. [assets.js](../kit/web/assets.js) hiện yêu cầu `mode: 'pbr'` cho GLB có xương, hình biến dạng hoặc clip. Nhánh `toon` thay lưới nên không thể chỉ bỏ kiểm tra đầu vào. Nếu dùng chung một mẫu có xương cho nhiều diễn viên, dùng [SkeletonUtils.clone](https://threejs.org/docs/pages/module-SkeletonUtils) ở nút bao trọn các xương và tách vật liệu khi cần đổi màu riêng.

### 3. Mỗi khung được tính lại từ thời điểm bài hát

Giả sử động tác bắt đầu ở phách `b0`, dài `N` phách và có danh sách thời điểm từng phách đã duyệt. Với khung `f`, tính `t = f / fps`. Tìm hai mốc bao quanh `t`, nội suy vị trí phách `b(t)`, rồi lấy pha `(b(t) - b0) / N` trong khoảng diễn. Lặp phần thập phân cho động tác tuần hoàn. Giới hạn pha từ 0 đến 1 cho động tác một lần. Như vậy cùng một động tác có thể bám đoạn nhạc thay đổi tốc độ.

Tạo module dùng chung, chẳng hạn `kit/web/kids/actor.js`, và truyền qua `S.build(...)` ở cả hai đường dựng. Node hiện nạp `scene.js` bằng URL dữ liệu nên import tương đối trực tiếp từ tệp cảnh có thể thất bại. Mỗi lần `update(t)` phải xác lập lại tư thế, nét mặt, lớp che và hướng nhìn. Với nhiều clip, tính thời gian cục bộ và [trọng số pha trộn](https://threejs.org/docs/pages/AnimationAction.html) từ lịch thay vì tích lũy theo lần cập nhật. Phân nhánh trước chỗ đọc dòng cuối của `TL.lines` để xử lý được bài không phụ đề.

## Phép thử trước khi chọn thêm thư viện

1. **Khớp và nét mặt.** Thử một nhân vật nguyên bản bước, dừng, đổi hướng nhìn, chớp mắt và vẫy tay. Kiểm tra đường viền ở nách, gối và cổ khi gập.
2. **Tương tác.** Kiểm tra một đoạn hai nhân vật chạm tay, một lớp che đi ngang và cảnh cận. Đo khoảng cách giữa hai bàn tay tại mốc chạm và độ trượt chân so với mặt đất trong pha trụ.
3. **Tua và chia đoạn.** So sánh tọa độ khớp, trạng thái biểu cảm và ảnh thô của cùng khung khi dựng tuần tự, đảo thứ tự và chia nhiều tiến trình trên cùng thiết bị. Kiểm tra ngay trước và sau mốc chuyển cảnh. Bổ sung vào [bài thử hiện có](../kit/test/forms.test.mjs) vốn mới kiểm tra một clip tịnh tiến đơn giản.
4. **Chi phí và hồi quy.** Ghi thời gian mỗi khung sau khi biên dịch shader, bộ nhớ và số lệnh vẽ ở khổ ngang. So sánh lại khung mẫu thuyết minh dọc. Chỉ thử thư viện khác khi thấy rõ vấn đề còn tồn tại, chẳng hạn khớp gãy ở cảnh cận hoặc chi phí tạo lại tư thế quá cao.
