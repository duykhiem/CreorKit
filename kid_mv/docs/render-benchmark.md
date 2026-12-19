# Kiểm tra tốc độ và chất lượng dựng kid_mv

## Phạm vi đo

Máy thử Windows dùng Core i7-8700K, GeForce GTX 1070 Ti 8 GB, driver 560.94, Node 22.15.0 và FFmpeg 9.0.2. Cảnh tổng hợp [benchmark-render](../kit/test/fixtures/benchmark-render) có ba nhân vật, chuyển động camera, chuyển cảnh, watermark và mã thứ tự trên từng khung. Cả hai phiên bản dùng cùng mã hoạt hình, cùng timeline và cùng FFmpeg. Đường chuẩn dùng bộ dựng Node trước thay đổi với các đường dẫn import trỏ về đúng thư viện. Thời gian đo từ lúc khởi động Node đến khi ghi xong MP4. Kết quả không bao gồm phân tích nhạc, ghép nhạc hay tải lên Drive.

## Kết quả trên máy thử

MP4 playback 1920 × 1080, 60 fps, 720 khung, thời lượng 12 giây. Cả hai dùng WebGL D3D11 và libx264 veryfast CRF 19.

| Bộ dựng | Lượt 1 | Lượt 2 | Lượt 3 | Trung vị |
|---|---:|---:|---:|---:|
| Trước tối ưu | 15,16 s | 15,32 s | 15,38 s | 15,32 s |
| Mặc định mới | 10,65 s | 10,73 s | 10,99 s | 10,73 s |

Cả sáu tệp có cùng SHA-256 `16e2d2204512a3e68c6b1230ad449254e4f9285c6d97b5b97be20e0ef98a1c23`. Đã kiểm tra thứ tự ảnh và thời gian từng khung. Với bản sao [safe-dialogue](../examples/safe-dialogue) gồm hai vai, ba sự kiện phát âm và 240 khung, ba cách dựng gồm bản chuẩn, `build.sh` mới và `--verify-overlay` cũng cho tệp giống hệt nhau, SSIM bằng 1.

Thử riêng 241 khung liên tiếp từ cùng timeline trên Canvas2D bằng `--cpu`. Một tiến trình mất 10,21 s, hai tiến trình mất 8,75 s và cho hai MP4 giống hệt nhau. Số liệu CPU chỉ so sánh trong cùng bộ dựng Canvas2D. Khử răng cưa và lọc texture có thể khác WebGL. Máy này chưa kiểm tra được Metal, GPU Linux hoặc hệ điều hành không cài driver đồ họa.

Trên máy thử, NVENC trực tiếp không khởi tạo được do phiên bản API của driver. Chế độ tùy chọn `--encoder=hardware` dùng được Windows Media Foundation. Bộ mã hóa này tạo luồng nén khác, nên không được dùng trong phép đo giữ nguyên chất lượng ở trên.

## Tự kiểm tra

Từ gốc repo, xem [cách đo tốc độ](kids-playback.md#kiểm-tra-chất-lượng-và-đo-tốc-độ). Chạy từng phép đo riêng khi máy rảnh. Với cảnh mới, dùng cùng độ phân giải, thời gian, thiết bị và bộ mã hóa cho cả hai lượt so sánh. Để kiểm tra từng điểm ảnh của lớp chữ, `--verify-overlay` dùng chung khung WebGL gốc cho cả hai đường vẽ. Cách này loại trừ khác biệt làm tròn giữa hai lần chạy GPU.

```powershell
node --test kid_mv/kit/test/render_pipeline.test.mjs kid_mv/kit/test/render_fidelity.test.mjs kid_mv/kit/test/render_backend.test.mjs kid_mv/kit/test/video_encoder.test.mjs kid_mv/kit/test/benchmark_render.test.mjs
```

Các bài thử tự tạo cảnh tạm. Chúng kiểm tra cả khi tiến trình con dừng giữa chừng, nhằm bảo đảm bản xuất trước vẫn nguyên vẹn. Số liệu đo phụ thuộc máy, cảnh và tải hệ thống, đặc biệt với các cảnh nhiều lớp bán trong suốt hoặc hiệu ứng toàn màn hình.
