# Ghép nhạc vào MP4 hoàn chỉnh

Sau khi duyệt hình và dựng xong [MV](kids-mv.md), giữ `picture.mp4` làm bản hình riêng. Nếu người dùng yêu cầu bản có nhạc, chạy lệnh sau trong thư mục bài với bản thu được phép sử dụng. Tất cả thao tác diễn ra trên máy.

## WAV hoặc MP3 từ Suno

Lệnh này lấy `audio` trong `song.json`, giữ nguyên luồng hình và mã hóa nhạc thành AAC với mức yêu cầu 192 kb/s.

```powershell
../../kid_mv/kit/.venv-music/Scripts/python.exe ../../kid_mv/kit/music_mux.py final.mp4
```

## Chỉ định tệp riêng

Tùy chọn `--picture` mặc định là `picture.mp4`. Dùng `--audio` để thay nguồn từ `song.json`. Nếu có bản AAC trong M4A đã căn đúng với bản hình, lệnh sao chép trực tiếp cả luồng hình và tiếng, giữ nguyên dữ liệu nén.

```powershell
../../kid_mv/kit/.venv-music/Scripts/python.exe ../../kid_mv/kit/music_mux.py ban-duyet.mp4 --picture picture.mp4 --audio "Bản thu.m4a"
```

Trên Linux và macOS thay `Scripts/python.exe` bằng `bin/python`. Có thể dùng Python hệ thống khi đã có FFmpeg trong PATH. Công cụ ưu tiên biến môi trường `FFMPEG`, tiếp theo là lệnh `ffmpeg`, rồi đến `imageio-ffmpeg` trong môi trường [phân tích nhạc](kids-music.md).

## Kiểm tra khi giao

- Chọn tên MP4 mới trong thư mục có sẵn. Công cụ từ chối ghi đè bất kỳ tệp nào. Tệp xuất chỉ xuất hiện sau khi vượt qua kiểm tra.
- MP4 chứa luồng hình đầu tiên của bản dựng và luồng tiếng đầu tiên của bản nhạc, được sắp xếp để phát sớm khi tải. Lệnh không cắt âm thanh, không thêm khoảng lặng và không thay đổi tốc độ.
- Công cụ đọc thời gian trình chiếu từng gói bằng FFmpeg `framecrc`. Sau khi bỏ qua gói đệm AAC có chỉ dẫn bỏ mẫu trước mốc 0, hai luồng phải bắt đầu ở 0 trong giới hạn một mili giây hoặc một đơn vị đồng hồ của luồng. Mốc kết thúc hai luồng được phép lệch tối đa một khung hình theo thời lượng trung bình của khung.
- Nếu kiểm tra thất bại, đối chiếu bản thu, phần dạo và thời lượng với nguồn dùng để tạo timeline. Dùng đúng bản thu từ đầu bài. Nếu đã cắt nhạc, tính lại timeline, duyệt mốc và dựng lại phần hình phù hợp.
- Kiểm tra mốc kỹ thuật không xác nhận hai bản nhạc giống nhau. Nghe lại ở đầu, giữa và cuối, đặc biệt các chỗ chuyển vai và chạm đạo cụ. Chỉ giao bản có nhạc khi người dùng yêu cầu.

Từ thư mục kid_mv, chạy `kit/.venv-music/Scripts/python.exe -B -m unittest kit.test.test_music_mux -v`. Bài kiểm tra dùng tín hiệu sin và hình đơn sắc tạm thời.
