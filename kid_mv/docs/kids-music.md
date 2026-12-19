# Music Intelligence cho kid_mv

Quy trình chạy cục bộ. Bản nhạc dùng làm đồng hồ, đầu ra picture.mp4 vẫn không có âm thanh. Nhạc, tệp lời và model không được đưa lên Git. Nên dùng lời gốc từ Suno. Khi có LRC theo câu hoặc mốc theo từng tiếng, ưu tiên các mốc đó.

## Môi trường

Nếu chưa có môi trường ở `kid_mv/kit/.venv-music`, từ gốc repo chạy một lần bằng PowerShell để tự phân tích nhạc.

```powershell
python -m venv kid_mv/kit/.venv-music
kid_mv/kit/.venv-music/Scripts/python.exe -m pip install -r kid_mv/kit/requirements-music.txt
```

Trên Linux/macOS thay Scripts/python.exe bằng bin/python. [librosa](https://librosa.org/doc/0.11.0/generated/librosa.beat.beat_track.html) phân tích nhịp. [imageio-ffmpeg](https://github.com/imageio/imageio-ffmpeg) cung cấp FFmpeg nếu chưa có trong PATH. Giữ quy tắc cài đặt của AGENTS.md. Nếu không phân tích nhạc và đã có FFmpeg thì vẫn chạy được quy trình đặt phách tay bằng Python thường.

## Nhập nhạc Suno và lời gốc

Từ gốc repo, chọn slug mới và thay các đường dẫn bằng tệp thật. LRC có sẵn thời gian từng dòng sẽ chính xác hơn TXT chưa căn mốc.

```powershell
python kid_mv/tools/new_video.py ngay-nang --channel "Tên kênh đã xác nhận" --audio "D:/Nhac/Ngay nang.mp3" --lyrics "D:/Nhac/Ngay nang.txt"
cd videos/ngay-nang
../../kid_mv/kit/.venv-music/Scripts/python.exe ../../kid_mv/kit/music_timeline.py
```

Kit chép nguyên hai tệp dưới tên music.mp3 hoặc music.wav và lyrics.txt hoặc lyrics.lrc trong thư mục bài đã được Git bỏ qua. Không ghi đè hai bản gốc, kể cả khi dùng --force. Cấu hình này dùng lời đã cung cấp, không chạy Whisper. Nếu lời được dán trong chat, có thể lưu trước vào videos/ngay-nang/lyrics.txt và dùng chính đường dẫn đó cho --lyrics.

TXT nên có mỗi câu trên một dòng, viết đủ các câu hát lặp. Kit giữ nguyên file nguồn, bỏ qua dòng nhãn như [Verse] hay [Chorus] khi hiện chữ. Khi nhập đủ hai tệp, kit tự bật [căn từng tiếng theo âm thanh](kids-lyrics.md). Thêm `--director` để phân vai và dựng cảnh nháp theo lời. Nếu không dùng Director, vai mặc định là `may`. Dùng voiceEvents để xác nhận tiếng phát ra từ miệng nhân vật trên hình.

## Phân tích bản nhạc

Sau khi tạo dự án theo [hướng dẫn MV](kids-mv.md), đặt bản WAV hoặc MP3 và lời gốc trong thư mục bài. Giữ channel, cast, shots, xóa cả ba trường bpm, offset, beats và xóa lời minh họa. Ghép các trường sau vào song.json.

```json
{
  "audio": "bai-hat.wav",
  "lyrics": [],
  "music": {
    "analyze": true,
    "sectionCount": 5,
    "lyricsFile": "loi.txt",
    "lipSync": {"enabled": true, "policy": "sources"},
    "singer": "may",
    "karaoke": true
  }
}
```

Trong thư mục bài, chạy bằng PowerShell.

```powershell
../../kid_mv/kit/.venv-music/Scripts/python.exe ../../kid_mv/kit/music_timeline.py
node ../../kid_mv/kit/render.mjs check
```

Xem timeline.json và markers.tsv. Cắt cảnh theo câu hát đã kiểm tra. Dựng ba ảnh xin duyệt trước khi xuất video. Dùng Git Bash chạy `sh ../../kid_mv/kit/build.sh picture.mp4` sau khi được duyệt. Build tự chọn môi trường kid_mv/kit/.venv-music khi có song.json. Nếu tự chỉ định PYTHON hoặc FFMPEG, giá trị đó ưu tiên.

- `analysis.bpm` và `analysis.beats` là nhịp đề xuất từ thay đổi năng lượng phổ, tính bằng BPM và giây. `beats` ở gốc là phách thực dùng. Đặt thủ công beats hoặc bpm và offset sẽ ưu tiên dữ liệu tay, kể cả khi analyze bật. Kiểm khả năng bắt nhầm nhịp đôi, nhịp nửa hoặc bắt trước tiếng trống đầu. Không hiểu phách đầu tiên mặc nhiên là đầu ô nhịp.
- `sections` chứa start, end, energy trong [0,1]. Kit dùng [phân cụm theo thứ tự thời gian](https://librosa.org/doc/0.11.0/generated/librosa.segment.agglomerative.html) trên phổ mel gộp theo phách, rồi tính RMS trung bình so với mức đỉnh RMS của bài. Bỏ sectionCount để ước lượng khoảng một đoạn mỗi 12 giây. Các mốc là gợi ý nơi âm sắc đổi, không xác nhận cấu trúc điệp khúc. Đặt sections thủ công nếu cần. Callback của scene.js nhận thêm section để điều khiển màu, hiệu ứng hoặc đạo cụ theo năng lượng.
- Với đoạn mở im lặng dài, âm lượng quá thấp hoặc nhạc tự do, hãy đặt phách tay. Nếu kit báo không dò được, tắt analyze và nhập beats. Mốc được lấy từ đầu bản thu kể cả khoảng lặng. Không cắt thời gian ở đầu hoặc cuối bản nhạc sau khi đã căn.
- Mốc lời điều khiển chữ và hành động. Chỉ những nguồn trong voiceEvents đã xác nhận mới điều khiển khẩu hình. Xem [căn lời](kids-lyrics.md) để đánh dấu hát nhập vai, hát nền, thoại, tiếng kêu, lời ngoài hình và xử lý dự án cũ.
- Nếu chỉ chỉnh hình nhiều lần, có thể chép beats và sections đã duyệt về song.json rồi tắt analyze. Không chỉnh trực tiếp timeline.json vì build sẽ tạo lại.

## Nhận dạng tiếng Việt tùy chọn

Chỉ dùng khi không có lời gốc. Cài thêm `faster-whisper==1.2.1` trong môi trường trên nếu cần. Chỉ định thư mục model CTranslate2 cục bộ được phép sử dụng như [mô hình đa ngôn ngữ Base](https://huggingface.co/Systran/faster-whisper-base). Kit không tự tải model. Thay lyricsFile bằng `"whisperModel": "../../kid_mv/assets/local/.models/faster-whisper-base"` và giữ lyrics rỗng.

Whisper hướng tới tiếng nói. Bản phối có dàn nhạc, bè hoặc nhiều từ lặp có thể cho kết quả sai hoặc rỗng. Kit cảnh báo và giữ nguyên phần nhịp nếu không có lời nhận được. Trong lần thử 22 giây với nhạc thiếu nhi, Base không trả về câu đáng dùng. Dùng tệp lời gốc cho sản xuất, nghe kiểm tra và sửa các chỗ ngân. Chưa thử với bản thu Suno của người dùng.
