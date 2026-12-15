# Cách làm video 3D giải thích cơ chế và cắt lớp cho CreorKit

**Cập nhật sau khảo sát.** Đã bổ sung [tra GLB qua Objaverse](objaverse.md) và [điểm neo theo bộ phận](../kit/web/forms.js). Ví dụ `M.anchor(node, [.03, 0, 0])` trả về hàm lấy điểm thế giới khi vẽ nhãn. Đã thử ở cụm vi sai và kiểm thử trường hợp cụm cha quay, đổi tỉ lệ rồi quay lại. Phép chiếu này chưa tự phát hiện khi vật khác che điểm neo.

Khảo sát ngày 16/12/2026. Đối chiếu tài liệu, bài nghiên cứu và mã nguồn công khai với cây làm việc CreorKit, gồm cả những file cục bộ ngoài commit `36f54a6`. Các nhận xét về chi phí và chất lượng là đánh giá kỹ thuật. Chưa chạy so sánh tốc độ hay chất lượng hình giữa các dự án. Đây là đề xuất thiết kế, các mục đề xuất chưa phải tính năng đã phát hành.

**Ưu tiên đầu tiên là chọn model theo cảnh khó nhất.** Nếu video giải thích phanh đĩa, hãy duyệt góc cận má phanh và đĩa ngay khi chọn xe. Xe có sơn và kính đẹp vẫn có thể chỉ có một ảnh phẳng sau vành bánh. Khi đó, giữ xe cho cảnh toàn, tìm riêng cụm phanh chính xác, dựng chuyển cảnh cùng trục bánh và ghi rõ nếu là sơ đồ nguyên lý. Có thể áp dụng cách này cho cả thiết bị, phương tiện và sinh vật.

## 1. Những gì CreorKit đã có và chỗ nên đầu tư

| Thành phần trong repo | Dùng được ngay | Đề xuất còn thiếu |
|---|---|---|
| [Tìm model](../tools/free3d.py) và [quy trình chọn](free3d.md) | Tìm bằng nhiều từ tiếng Anh, đối chiếu tên và thẻ, xem bốn góc, lưu nguồn và lý do chọn. Các nguồn tự động giới hạn CC0. | Thêm ảnh đúng góc cận của cảnh, sơ đồ các bộ phận và một lần thử mở lớp ngoài trước khi chọn. Ghi riêng ứng viên toàn vật và ứng viên cận cảnh. |
| [Nạp GLB](../kit/web/assets.js) | Toon cho hình tĩnh. Chế độ PBR giữ chất liệu, chiếu sáng môi trường và cho phép chọn clip, đặt thời gian bằng `userData.seek`. | Kiểm tra node, tỷ lệ, điểm xoay, phiên bản GLB, ảnh nhúng và clip trước khi dựng. Clip có tên “walk” chưa chứng minh chân chạm đất đúng. |
| [Dựng hình](../kit/web/forms.js) và [quy tắc hình](modeling.md) | Dựng theo tiết diện, nối hai điểm thật, dựng vỏ tròn có bề dày bằng `shellArc`. Hàm `explode` ghi vị trí gốc và dịch từng cụm theo độ mở chung. | Định nghĩa thứ tự mở, hướng, khớp và vùng giữ nguyên. Kiểm tra xuyên nhau ở cả giữa chuyển động. Tách vỏ tròn bằng `shellArc` chỉ áp dụng cho kết cấu phù hợp. |
| [Nhãn](../kit/web/overlay.js), [Node](../kit/render.mjs) và [trình duyệt](../kit/web/main.js) | Chiếu điểm 3D ra màn hình, bố trí chữ bằng độ lệch. | Cho điểm chỉ đi theo vật chuyển động, kiểm tra bị che và tránh giao nhau với phụ đề. Dùng một phép tính chung cho hai đường dựng. |
| [Bảng ảnh](../kit/sheet.mjs), [ước lượng nhịp](../tools/estimate.py) và [timeline](../kit/timeline.py) | So sánh các ảnh đã dựng, kiểm tra lời đọc và thời điểm hành động. | Thêm bảng kiểm cho ảnh cận, vị trí nối, lớp trong và liên tục chuyển động. Giữ kiểm duyệt ba ảnh trước khi dựng hết. |

### Cách chọn theo dữ liệu có thật trong model

| Nhận thấy khi kiểm tra | Cách dựng nên chọn | Giới hạn phải ghi nhận |
|---|---|---|
| Vỏ và ruột đã tách đúng thành cụm | Dùng nguyên cụm, nhóm theo chức năng, mở từng lớp theo trục lắp. | Tên node do người xuất file đặt có thể sai hoặc trùng. Kiểm tra bằng ảnh tô riêng từng cụm. |
| Chỉ có vỏ đẹp | Tìm cụm trong riêng. Giữ một mốc chung giữa hai góc máy, thí dụ vành bánh. Nếu khác loại hoặc đời, ghi “minh họa nguyên lý”. | Không suy ra cấu tạo thật từ vỏ. Đừng cắt vỏ để lộ khoảng trống hoặc gắn ruột tùy ý. |
| Một mesh nhưng có các đảo hình học rời | Thử tách theo mặt kề, kiểm tra lại ảnh từng mảnh, ghép các mảnh cùng chức năng. | Đường nối UV có thể làm một linh kiện bị chia vụn. Chi tiết chạm nhau có thể vẫn dính liền. |
| Mesh liền, không có lớp trong | Dùng model cho góc toàn, dựng riêng phần giải thích có tài liệu kỹ thuật. Nếu thiếu cơ sở, đổi câu hỏi sang điều quan sát được. | Tăng số tam giác, đổi đèn hoặc làm mờ vỏ đều không bổ sung chi tiết thiếu. |
| Da biến dạng theo xương hoặc morph | Dùng PBR và clip có sẵn. Chọn điểm nhãn trên bề mặt biến dạng hoặc xương thích hợp. | Bộ xương điều khiển hoạt ảnh chỉ định nghĩa các biến đổi. Cần nguồn giải phẫu riêng để minh họa xương thật. |

## 2. Dự án gần nhất với video 3D giải thích cơ chế

Các giấy phép dưới đây được đọc từ tệp ở từng dự án. Cần kiểm tra riêng nguồn của model, ảnh, âm thanh, phông và cả trọng số học máy. Với dự án có dịch vụ tùy chọn, chỉ xét phần mã và phương pháp chạy cục bộ. Không cần dùng tài khoản trả phí hoặc tín dụng dùng thử để thực hiện các đề xuất.

| Dự án và nguồn | Điểm đáng học | Hạn chế và cách dùng trong CreorKit |
|---|---|---|
| [Lemo-Opuscar, Line-Art Cutaway](https://github.com/lemomo-ai/lemo-opuscar/blob/main/styles/hardcore-info/STYLE.md) và [kiểm thời gian đọc](https://github.com/lemomo-ai/lemo-opuscar/blob/main/core/render/readcheck.mjs) | Giữ tỉ lệ khi xoay và tháo cụm, phân biệt đường bao với mặt cắt, kiểm chữ theo khoảng thời gian hiện. | Nét kỹ thuật làm rõ cấu trúc nhưng không kiểm chứng vật liệu. Giữ phong cách của kit, dùng nhấn mép cắt và đo thời gian đọc tiếng Việt. [Giấy phép phân theo tệp](https://github.com/lemomo-ai/lemo-opuscar/blob/main/LICENSE) gồm mã MIT, tài liệu CC BY-NC 4.0 và điều khoản riêng của bên thứ ba. |
| [OpenMontage, dựng thế giới](https://github.com/OpenMontageInc/OpenMontage/blob/main/.agents/skills/threejs-world-generation/SKILL.md) và [danh mục tài sản](https://github.com/OpenMontageInc/OpenMontage/blob/main/tools/graphics/threejs_asset_catalog.py) | Tách địa hình, mốc chính, cảnh nền và máy quay. Có thông tin nguồn, giấy phép và hàm tính SHA-256 cho gói Kenney. | Gói cảnh quan phù hợp hậu cảnh, ít giá trị cho cận cảnh cơ khí. Dùng ý tưởng kiểm tra nguồn và bố cục, viết độc lập trong kit. [Mã dự án AGPLv3](https://github.com/OpenMontageInc/OpenMontage/blob/main/LICENSE), một số gói trong danh mục là CC0. |
| [open-3d-skills, mã tách cụm](https://github.com/Moh4696/open-3d-skills/blob/main/skills/exploded-view/assets/explode.js) · [MIT](https://github.com/Moh4696/open-3d-skills/blob/main/LICENSE) | Chia thời gian mở từng nhóm, tăng giảm tốc êm, ghim nhãn theo tọa độ cục bộ, có các chế độ mặt cắt và xuyên thấu. | Phụ thuộc vào cụm được khai báo đúng. Chuyển phép tính vị trí sang Canvas trong kit, bỏ tương tác chuột và HTML. Kiểm riêng shader viền. |
| [Exploded Lens, mã cảnh](https://github.com/wonjyou/exploded-lens/blob/main/main.js) | Từng vòng của ống kính có thứ tự, độ dời, góc xoay. Máy quay lùi khi cụm kéo dài, hữu ích cho khung dọc. | Mẫu đồng trục đặc thù. Tách xuyên tâm một GLB bất kỳ có thể sai đường tháo. Chưa xác minh được giấy phép mã, chỉ tham khảo cách dựng. |
| [3D Product Visualization, cách dựng](https://github.com/Vedmeena21/3D-product-visualization/blob/main/docs/how-it-works.md) · [MIT](https://github.com/Vedmeena21/3D-product-visualization/blob/main/LICENSE) | Cùng một thời điểm cho cùng một tư thế khi xem thử và khi xuất từng khung. Hữu ích cho quay chậm ở khoảnh khắc cơ cấu hoạt động. | Demo sản phẩm cụ thể. Không thể suy ra trục hay vị trí lắp cho sản phẩm khác. Kiểm bằng cách dựng khung theo thứ tự đảo. |
| [explainer-video, hướng dẫn cắt máy](https://github.com/doorlessai/explainer-video/blob/main/styles/machine-cutaway-3d/STYLE.md) · [MIT](https://github.com/doorlessai/explainer-video/blob/main/LICENSE) | Đi từ vật nguyên đến bộ phận đang làm việc. Đổi mũi tên và nhãn đúng lúc đổi chiều dòng chảy. | Là chỉ dẫn dàn cảnh. Vẫn cần tìm model và kiểm chứng cơ chế. Có thể vận dụng để chuyển từ xe nguyên chiếc đến phanh ở bánh. |
| [Motion Educator](https://github.com/zeative/motion-educator) và [mã phân tích khung hình](https://github.com/zeative/motion-educator/blob/main/kit/tools/analysis.mjs) · [MIT](https://github.com/zeative/motion-educator/blob/main/LICENSE) | Dùng bảng phân cảnh điều phối nhịp, đo bảng màu và thay đổi giữa các khung bằng FFmpeg. Có thể phát hiện cảnh gần đứng hình hoặc đổi sáng đột ngột. | Một cảnh đứng yên có thể có chủ đích. Điểm hình ảnh không đo được độ chính xác của khớp hay giải phẫu. Dùng cảnh báo để chọn khung cho người xem lại. |
| [Idea to 3D](https://github.com/jackywest/idea-to-3d) và [nguồn model](https://github.com/jackywest/idea-to-3d/blob/main/skills/idea-to-3d/assets/NOTICE.md) · [MIT](https://github.com/jackywest/idea-to-3d/blob/main/LICENSE) | Dùng clip có sẵn, cho máy quay theo hành động và giữ mốc không gian. Phù hợp cảnh có động vật hoặc người tương tác. | Tài sản hoạt hình có độ chi tiết khác yêu cầu mô tả thực tế. Học cách chọn cỡ cảnh và điểm theo dõi, tìm riêng model đúng loài và dáng. |

## 3. Công cụ miễn phí để chuyển từ file tải về sang cảnh có thể giải thích

| Nguồn | Ưu điểm | Điểm yếu và quyết định |
|---|---|---|
| [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) · [Apache-2.0](https://github.com/KhronosGroup/glTF-Validator/blob/main/LICENSE) | Trả báo cáo lỗi cấu trúc và thống kê máy đọc được. Có thể chạy cục bộ trước khi tạo ảnh xem thử. | File hợp lệ vẫn có thể dùng phần mở rộng kit chưa hỗ trợ. Kiểm tiếp các yêu cầu trong [free3d.md](free3d.md), gồm bộ đệm và ảnh PNG/JPEG nhúng trong GLB, tránh Draco, Meshopt, KTX2. |
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform) · [MIT](https://github.com/donmccurdy/glTF-Transform/blob/main/LICENSE.md) | Đọc và chỉnh cấu trúc glTF bằng JavaScript, có thể tạo một bản tương thích từ tệp nguồn đủ quyền sử dụng. | Giải nén có thể tăng mạnh RAM. Không tự động gộp hoặc làm phẳng node có khớp. So sánh clip, ảnh, tên và cây node trước và sau. |
| [Trimesh, tách theo mặt kề](https://github.com/mikedh/trimesh/blob/main/trimesh/graph.py) · [MIT](https://github.com/mikedh/trimesh/blob/main/LICENSE.md) | Dò những mảnh rời trong một mesh tĩnh. Có thể thử ở bước phân tích file trong Python. | `split` mặc định ưu tiên mảnh kín. Khi kiểm kê, thử `only_watertight=False` để không bỏ mất các tấm mỏng. Dùng bản sao và giữ nguyên GLB gốc để tránh mất vật liệu hoặc rig. |
| [occt-import-js](https://github.com/kovacsv/occt-import-js) · [LGPL-2.1 theo tệp LICENSE](https://github.com/kovacsv/occt-import-js/blob/main/LICENSE.md) và [exploded_viewer](https://github.com/siatwangmin/exploded_viewer) | Có thể đọc STEP thành cây cụm, chọn đơn vị, điều chỉnh mức chia lưới. Dự án thứ hai minh họa lập bảng ánh xạ STEP sang GLB và bật tắt bộ phận. | Phải có CAD được phép dùng. Cần xử lý vật liệu, đơn vị và cấu trúc lồng nhau. Demo tách ở cấp trên cùng. Chưa xác minh giấy phép của viewer. Chỉ cân nhắc nhập CAD ngoại tuyến khi GLB thiếu cụm cần thiết. |
| [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/main/Models/Models.md) | Tạo tình huống kiểm tra vật liệu, chuyển động và các phần mở rộng đã biết, giúp phân biệt lỗi kit với lỗi file. | Giấy phép thay đổi theo model. Dùng tài sản phù hợp để kiểm thử, kiểm lại ghi công và bộ lọc CC0 trước mọi lựa chọn tự động. |

### Ba kỹ thuật tạo mặt cắt

1. **Tạo sẵn lớp vỏ cắt hoặc tách node.** Dùng hình học có bề dày, cả mặt trong, mặt ngoài và hai đầu cắt. Ưu tiên cách này cho vách nhiều lớp, ống và vỏ tròn. Thời gian dựng dễ dự đoán. Cần dựng thêm khi hình cắt phức tạp hoặc góc cắt thay đổi liên tục.
2. **Cắt bằng mặt phẳng và tô mặt cắt qua stencil.** [Ví dụ chạy thử](https://threejs.org/examples/webgl_clipping_stencil.html) và [mã Three.js](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_clipping_stencil.html) đếm các mặt trước và sau để tô vùng giao. Ưu điểm là có thể di chuyển mặt phẳng mà không tái tạo mesh mỗi khung. Lưới hở và nhiều lớp chồng dễ cho vùng tô sai, như [trường hợp GLTF trên diễn đàn Three.js](https://discourse.threejs.org/t/stencil-clipping-gltf-weird-backfaces/41936). Chỉ thử sau khi kiểm chứng cơ chế tách cụm.
3. **Trừ thể tích bằng CSG.** [three-bvh-csg](https://github.com/gkjohnson/three-bvh-csg) · [MIT](https://github.com/gkjohnson/three-bvh-csg/blob/main/LICENSE) hỗ trợ tạo cửa sổ có hình tùy ý và hình học mặt cắt có thể giữ lại. Tác giả cảnh báo về độ chính xác số và hình học đầu vào cần kín. Ưu tiên tính một lần cho vật cứng rồi tái dùng. Tránh tính lại cho từng khung của một GLB nặng.

**Lưu ý khi thử stencil trong CreorKit.** [toon.js](../kit/web/toon.js) đã dùng stencil cho phần viền của vật mờ trong `setAlpha`. [studio.js](../kit/web/studio.js) còn đọc độ sâu để tạo bóng tiếp xúc. Nếu bổ sung cắt động, cần tách lượt vẽ hoặc mặt nạ stencil, thêm xử lý mặt phẳng cắt cho cả shader chính và viền, kiểm tra độ sâu của nắp cắt. Chỉ bật `localClippingEnabled` chưa xử lý các shader tự viết. Trường hợp thử đầu tiên nên có vỏ đục, cửa kính mờ và một chi tiết màu sáng phía sau để phát hiện tô tràn.

## 4. Nghiên cứu, hướng dẫn và bài chia sẻ có thể chuyển thành tính năng

| Công trình hoặc hướng dẫn | Điểm mạnh có thể áp dụng | Giới hạn |
|---|---|---|
| [Agrawala và cộng sự, 2003](https://aperture.stanford.edu/papers/assembly_instructions/) và [nghiên cứu đánh giá](https://aperture.stanford.edu/papers/assembly_instructions_study/) | Lập thứ tự thao tác và trình bày hình theo nhóm dễ nhận biết. Giữ mốc cố định khi thêm hoặc bỏ chi tiết. | Kết quả về chỉ dẫn lắp ráp không xác định thời lượng tối ưu cho video dọc tiếng Việt. Cần thử với lời đọc thực. |
| [Li và cộng sự, SIGGRAPH 2007](https://grail.cs.washington.edu/projects/cutaways/) | Tác giả khai báo trước cấu trúc được cắt và cách để lộ nó. Có thể đặt tham số riêng cho mỗi lớp che một mục tiêu. | Cần hiểu bộ phận nào che mục tiêu và vật nào phải giữ. Không tự bổ sung nội thất còn thiếu. |
| [Li và cộng sự, SIGGRAPH 2008](https://grail.cs.washington.edu/wp-content/uploads/2015/08/li2008ago.pdf) | Biểu diễn quan hệ tách giữa chi tiết, tận dụng cấu trúc lồng nhau và xét các phần gài vào nhau. Có thể bắt đầu bằng đường phụ thuộc “mở nắp trước khi kéo lõi”. | Đòi hỏi phân tách đúng linh kiện. Khoảng cách hiển thị đẹp không bảo đảm đường tháo khả thi. |
| [ASAP, lập kế hoạch tháo lắp có ràng buộc vật lý](https://asap.csail.mit.edu/) | Phân biệt thứ tự có thể thực hiện với sơ đồ minh họa. Học cách loại chuyển động xuyên vật và xét mô hình đỡ. | Tìm kiếm và mô phỏng quá nặng cho phần lớn video. Kiểm một số tư thế trung gian trước, ghi rõ những cảnh chỉ là sơ đồ. |
| [Tổng quan về nhãn bên ngoài](https://onlinelibrary.wiley.com/doi/10.1111/cgf.13729) và [Vaaraniemi và cộng sự, 2012](https://www.cs.cit.tum.de/fileadmin/w00cfj/cg/Research/Publications/2012/Force_Labeling/2012_Vaaraniemi_Temporally_Coherent_Real-Time_Labeling_of_Dynamic_Scenes.pdf) | Chọn vị trí nhãn theo độ chồng lấp, chiều dài đường chỉ và tính ổn định theo thời gian. | Tối ưu độc lập từng khung làm nhãn dễ nhảy. Với ít nhãn, thử các vị trí rời rạc và chọn một phía ổn định cho cả cảnh. |
| [Three.js, chiếu điểm và kiểm che](https://threejs.org/manual/pages/align-html-elements-to-3d.html) và [model-viewer, điểm bám động](https://modelviewer.dev/examples/annotations.html) | Dùng tia kiểm tra vật che với chi tiết cứng. Với da biến dạng, bám một tam giác bằng trọng số của ba đỉnh sau biến dạng. | Chi phí dò tia tăng với mesh phức tạp. Phải lọc kính, viền, vật ẩn và phần đã bị cắt. Chuyển phép chiếu sang Canvas, không thêm phần tử HTML vào đường dựng Node. |
| [PartField, ICCV 2025](https://research.nvidia.com/labs/toronto-ai/partfield-release/) và [mã nghiên cứu](https://github.com/cad-results/PartField) | Gợi ý nhóm bề mặt trên vật không có cấu trúc linh kiện rõ. | Phân vùng hình dạng chưa cho biết khớp, thứ tự lắp hay cấu tạo bên trong. [Điều 3.3](https://github.com/cad-results/PartField/blob/main/LICENSE) giới hạn mục đích phi thương mại. Chỉ đọc để hiểu hướng nghiên cứu, loại khỏi quy trình sản xuất chung. |

## 5. Tham khảo cách kể chuyện bằng hình

- [Cutaway Labs](https://cutawaylabs.org/) ghép phần thuyết minh với các trạng thái lắp hoàn chỉnh, tách cụm, cắt lớp và xem riêng bộ phận. [Bài phanh đĩa](https://cutawaylabs.org/things/floating-disc-brake) dùng một câu hỏi xuyên suốt. Điểm hay là người xem luôn có thể tìm lại bộ phận trong toàn cảnh. Video tuyến tính cần tự đưa khán giả trở về góc toàn, vì họ không điều khiển được máy quay.
- [Bartosz Ciechanowski, Internal Combustion Engine](https://ciechanow.ski/internal-combustion-engine/) và [Airfoil](https://ciechanow.ski/airfoil/) cho phép lần theo từng thay đổi của cơ cấu hoặc dòng khí. Có thể học cách giữ góc nhìn rồi thay một biến để so sánh. Với màn hình dọc, nên bỏ các điều khiển tương tác và để lời đọc dẫn dắt hai trạng thái. Không sao chép hình, mã hay trình tự cảnh của tác giả.

### Ca thử đề xuất cho từng nhóm chủ đề

Các tình huống dưới đây minh họa cách kiểm tra, không phải kết quả chấm các video đã dựng.

| Ca thử và từ khóa tiếng Anh | Ba góc nên so sánh | Lỗi cần phát hiện |
|---|---|---|
| Máy bay · `high bypass turbofan`, `turbofan engine cross section`, `fan rotor` | Toàn bộ động cơ dưới cánh → cận vành và cánh quạt → cắt dọc cho thấy đường qua lõi và đường vòng. [Sơ đồ NASA Glenn](https://www.grc.nasa.gov/WWW/K-12/airplane/turbfan.html). | Mũi tên xuyên vách, cánh quạt quay sai tâm, vỏ không có độ dày, gán một tỉ lệ lực đẩy cho mọi động cơ. |
| Ô tô · `floating disc brake`, `sliding caliper`, `ventilated brake rotor` | Xe nguyên chiếc → cận bánh → cụm phanh với má ở hai phía. [Tham khảo cơ cấu loại trượt](https://cutawaylabs.org/things/floating-disc-brake). | Cụm cố định quay cùng đĩa, nhãn trôi khỏi má phanh, dùng hình của loại khác với lời đọc. |
| Tàu hỏa · `railway wheelset`, `railroad wheelset`, `wheel tread profile` | Toàn toa → trục và hai bánh → mặt lăn tiếp xúc ray khi trục lệch ngang. [Railway Engineering, mục 10](https://railwayengineering.no/chapters/10-wheel-rail-interaction/). | Trục cứng nhưng hai bánh quay hai tốc độ góc khác nhau, mặt lăn nhấc khỏi ray, phóng đại độ côn mà không ghi chú. |
| Máy giặt · `front loading washer`, `perforated drum`, `door boot seal`, `crumpled garment` | Vỏ nguyên vẹn → cận gioăng cửa và quần áo → vách cắt có bề dày, thấy lồng và thùng. | Quần áo trông như viên nhựa, lò xo không có điểm tựa, dây kết thúc giữa không trung, nhiều lớp mờ làm bạc màu. Đây là các dấu hiệu có thể kiểm tra trực tiếp từ ảnh mẫu người dùng. |
| Khủng long · `Tyrannosaurus rex`, `T. rex rigged`, `Tyrannosaurus rex skull` | Dáng toàn thân → bàn chân đang đặt xuống → sọ hoặc khớp có nguồn riêng nếu thực sự cần giải thích. | Dùng sai loài, dùng xương rig làm giải phẫu, bàn chân trượt, nhãn không bám khi da biến dạng. Ghi rõ đặc điểm phục dựng còn chưa chắc chắn. |

## 6. Thứ tự triển khai đề xuất

### P0 · Có thể làm ngay với kit hiện tại

1. **Chọn bằng ảnh cận.** Với mỗi chủ đề, liệt kê câu hỏi, chi tiết bắt buộc nhìn thấy, ảnh tham chiếu và nguồn. Tìm toàn vật và cụm đó bằng các truy vấn tiếng Anh riêng. Với mỗi ứng viên, xem bốn góc chuẩn và dựng thêm cận cảnh đúng cỡ khung cuối. Loại model sai loại, không rõ quyền, thiếu góc nhìn cần thiết hoặc còn logo không xử lý được. Ghi quyết định trong `FACTS.md`.
2. **Dựng một chuyển động đọc được.** Mỗi nhóm bộ phận có thời điểm bắt đầu và kết thúc riêng. Khởi tạo `M.explode` một lần cho mỗi nhóm độc lập. Ở thời điểm `t`, tính `u = clamp((t - start) / (end - start), 0, 1)` với `end > start`. Truyền `u*u*(3-2*u)` để mở êm, đảo tiến độ để đóng. Hướng dịch nằm trong hệ tọa độ của node cha. Dùng một node bọc bên ngoài nếu chi tiết còn tự quay. Giữ máy quay đứng yên trong nhịp khó đọc, chỉ lùi khi cụm sắp chạm biên.
3. **Ghim nhãn sau chuyển động.** Với bộ phận cứng, sau khi cập nhật tư thế, tính `node.localToWorld(localPoint.clone()).toArray()` và cập nhật giá trị trong `anchors` rồi mới chiếu. Nếu timeline gọi lại cùng một thời điểm, kết quả phải giống nhau. Đừng cộng dồn vị trí theo số khung đã chạy.
4. **Kiểm hình trước khi dựng dài.** Dùng [bảng ảnh](../kit/sheet.mjs) để đặt khung đầu, cận cảnh và cắt lớp cạnh nhau. Xem cả ở kích thước điện thoại và ảnh gốc. So sánh thêm ảnh `DETAIL=0` ở đúng một thời điểm. Dựng thử ba giây ở cảnh nặng, ghi ms/khung và cấu hình máy theo [AGENTS.md](../AGENTS.md). Duyệt ba ảnh theo quy trình của repo trước khi dựng cả video.

### P1 · Bổ sung một lần cho mọi chủ đề

| Việc đề xuất | Nơi phù hợp | Điều kiện kiểm tra |
|---|---|---|
| Xuất bảng kiểm kê GLB gồm node cha, tên, đường dẫn, hộp bao, vật liệu, skin, morph, clip và phần mở rộng. Tạo ảnh tô riêng các nhóm. | [free3d.py](../tools/free3d.py), [model_preview.js](../kit/model_preview.js) | Có thể phân biệt hai bánh cùng tên, nhận ra vỏ rỗng và tệp không tương thích trước khi dựng. Không tự chấm “cấu tạo đúng” chỉ từ số node. |
| Cho khai báo nhóm, thứ tự, khoảng thời gian, điểm xoay, hướng dịch và bộ phận phải lộ ra. Dùng lại `explode` cho trường hợp cũ. | [forms.js](../kit/web/forms.js) và [mẫu cảnh](../kit/scene_template.js) | Gọi các mốc 0 → 1 → 0,5 → 0 theo tiến độ và so với cùng mốc khi đi tuần tự. Trở về đúng vị trí, không làm lệch con khi cha có xoay. |
| Thử vị trí nhãn ở hai phía trong vùng an toàn. Chọn bên ổn định theo toàn cảnh, phạt giao đường chỉ, che chữ hoặc cắt mất vật chính. Cho phép ghi đè thủ công. | [overlay.js](../kit/web/overlay.js) và cùng một phép chiếu cho hai đường dựng | Không đè phụ đề, không trỏ xuyên lớp đục, không nhảy bên khi dựng từng đoạn song song. Nếu không đủ chỗ, ưu tiên nhãn quan trọng hoặc đổi góc. |
| Kiểm tra ảnh sau thay đổi | [bộ kiểm thử](../kit/test/) và [bảng ảnh](../kit/sheet.mjs) | Dùng cùng model, cùng thời điểm và cùng máy quay giữa hai bản để phân biệt hiệu quả của vật liệu, hình học và chuyển động. Chạy lại với ít nhất một vật cơ khí và một vật hữu cơ. |

### P2 · Chỉ đầu tư khi có ca thử đòi hỏi

Thử nhập CAD khi nhiều video cần chi tiết cơ khí mà thư viện GLB không có. Thử mặt cắt động khi tách lớp hay mặt cắt dựng sẵn không thể hiện được chuyển động cần giải thích. Đo riêng thời gian nạp, RAM, ms/khung và lỗi viền trên cùng một cảnh. Chỉ đưa vào đường dựng mặc định khi ảnh cải thiện rõ và các cảnh cũ vẫn đạt. Không đặt dịch vụ tạo 3D trả phí, model học máy hạn chế thương mại hoặc một trình dựng khác làm điều kiện để dùng kit.

**Tiêu chí nghiệm thu quan trọng nhất** là người xem có thể chỉ ra đúng bộ phận, thấy nó nối với đâu và hiểu điều gì thay đổi trước và sau hành động. Nếu ba ảnh đẹp nhưng điểm nối vẫn sai, sửa hình học hoặc nguồn model trước khi tăng độ phân giải.
