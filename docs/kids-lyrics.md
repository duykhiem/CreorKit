# Căn lời và khẩu hình tiếng Việt

## Nhập bài Suno

Dùng [môi trường phân tích nhạc](kids-music.md) và [quy trình Director](director/README.md). Từ gốc repo trên Windows, thay đường dẫn và tên kênh bằng thông tin của bài.

```powershell
$py = (Resolve-Path kit/.venv-music/Scripts/python.exe).Path
& $py tools/new_video.py bai-moi --mode kids_mv --channel "Tên kênh đã xác nhận" --audio "bai.wav" --lyrics "loi.txt" --director
Set-Location videos/bai-moi
node ../../kit/kids_qa.mjs --strict
```

Dự án mới có WAV hoặc MP3 và TXT hoặc LRC tự bật `music.lipSync`. Dự án cũ giữ cách dựng trước đây tới khi đặt `"lipSync": true` trong `music`. Khi dùng tính năng này, kit tạo lại `vocalEvents` từ lời mỗi lần chạy. Nếu một cảnh cũ tự đặt trường cùng tên, hãy đổi tên dữ liệu riêng của cảnh trước khi bật.

- **TXT** cần đủ mỗi câu một dòng, kể cả câu lặp. Kit tìm các đoạn có tín hiệu nổi bật, khoảng nghỉ và phách để ước lượng ranh giới câu. Nhãn riêng dòng như `[Verse]` được bỏ qua khi tính mốc.
- **LRC và mốc tay** giữ nguyên giới hạn câu. Mốc `words` đã đặt sẽ được giữ nguyên. Các tiếng còn lại được căn theo bản thu. Nếu thiếu audio, kit đánh dấu ước lượng.
- **Căn từng tiếng** dùng NumPy, SciPy và SoundFile ngay trên máy. Kit phân tích phổ mỗi 10 ms, giảm phần nhạc trải rộng hai kênh, tìm thời điểm âm thanh tăng và giảm rồi dùng quy hoạch động để chọn các mốc tăng dần. Các câu cùng độ dài và số tiếng giúp ước lượng nhịp lặp. Từ gốc luôn được giữ. Độ phân giải 10 ms là bước lấy mẫu, độ chính xác còn phụ thuộc bản phối. Xem [cách SciPy tìm đỉnh](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html).
- **Giới hạn** gồm tiếng đệm lớn, hát bè, nhạc cụ nằm ở giữa hai kênh, đoạn đọc tự do và câu Suno tự lặp thêm. Những tiếng ngoài tệp lời, chẳng hạn tiếng kêu hiệu ứng, có thể bổ sung bằng `mouthCues`. Không cần tải model hay chạy Whisper khi đã có lời.

## Phân vai và kiểm tra

1. Đọc `director-brief.json` và `lip-sync.json`. `events` ghi người hát, câu, tiếng, thời gian tuyệt đối, dáng miệng và nguồn phân vai. `reviewLines` đếm từ 1. `confidence` đo mức rõ của tín hiệu, không phải xác suất đúng lời. Nghe lại phần dạo, câu không nêu tên, chỗ có bè, âm lặp và những câu được đánh dấu. Có thể nhập `markers.tsv` vào Audacity để xem nhãn theo vai.
2. Trong bản nháp, Director suy vai từ lời và giữ người vừa hát cho câu đáp không nêu tên. Nếu lời chỉ nhắc tên một nhân vật mà người khác hát, sửa `singer` trong beat của `direction.json`. Thứ tự ưu tiên là `singer` của tiếng, câu, beat rồi đến `actor` của beat. Ngoài Director dùng `music.singer` hoặc vai duy nhất. `vocal:false` tắt nhép tự động. Khi ngủ hoặc ở đoạn nhạc dạo, muốn cho hát thì đặt rõ `singer` hoặc `vocal:true`. Có một vai hát chính ở mỗi thời điểm. Có thể đặt `mouthCues` cho bè cùng lúc. Mốc tay luôn thắng trên phần giao nhau của đúng nhân vật.
3. Chỉ sửa mốc cần thiết. Ví dụ dưới đây sửa tiếng thứ hai của câu thứ ba trong phần `music` của `song.json`. Thời gian là giây từ đầu bản thu. Giữ các khóa khác của dự án.

   ```json
   {
     "lipSync": {
       "enabled": true,
       "corrections": [
         {"line": 3, "word": 2, "text": "chíp", "start": 8.32, "end": 8.47, "singer": "bird"}
       ]
     }
   }
   ```

   Đặt ít nhất một trong các trường `start`, `end`, `singer`, `vocal`. Chữ phải khớp cả dấu câu. Các mốc phải thuộc câu và không chồng tiếng bên cạnh. Nếu câu đã có `words` thủ công, sửa trực tiếp ở đó. Nếu sai cả ranh giới câu, dùng LRC hoặc `lyrics` có mốc. Giữ nguyên file lời gốc.
4. Chạy lại `& $py ../../kit/music_timeline.py` và `node ../../kit/kids_qa.mjs --strict`. Kiểm `director-review.json` và `kids-qa.json`. Kit kiểm một khung ở phần nguyên âm của từng tiếng, cảnh báo nếu vai khuất ngoài khung, miệng đóng ngoài dự kiến hoặc mốc quá ngắn. Kiểm tra này đối chiếu hình với lệnh diễn, cần nghe để kiểm tra lệnh diễn với nhạc.
5. Trong callback của `Kids.stage`, dùng `lipAt(id,t)` với giây tuyệt đối cho nhân vật tự vẽ ngoài `cast`. Với vai trong `cast`, `pose` nhận dáng miệng ở tham số thứ năm và `a.mouth`. Chuyển góc, đổi dáng, gáy và gầm dùng chung đồng hồ âm thanh. Khi tắt `lipSync`, bỏ qua báo cáo khẩu hình từ lần chạy cũ.

## Cấu hình thủ công

Trong [quy trình MV](kids-mv.md), thêm các trường sau vào `song.json` của bài. Đặt `lyrics` thành mảng rỗng nếu dự án vẫn còn lời của bài mẫu. Thay `may` bằng ID người hát đã khai báo trong `cast`.

```json
{
  "music": {"lyricsFile": "loi.lrc", "singer": "may", "lipSync": true},
  "lyrics": []
}
```

Chạy `python ../../kit/music_timeline.py` trong thư mục bài. Kiểm tra `lyricsSource`, `lyrics[].words`, `mouthCues` và `musicWarnings` trong `timeline.json`. Bỏ `music.singer` và tắt `music.lipSync` nếu chỉ cần lời. Mỗi lần chạy sẽ tạo lại timeline. Hãy ghi chỉnh sửa lâu dài vào `song.json` hoặc tệp lời.

## Chọn một nguồn lời

1. **Mốc đã duyệt.** Mảng `lyrics` có nội dung luôn được ưu tiên. Mỗi câu có `start`, `end`, `text`. Có thể thêm `words` với ba trường tương tự cho từng tiếng, theo thứ tự và trong giới hạn câu. Dùng giây tuyệt đối từ đầu bản nhạc, kể cả phần dạo.
2. **Lời có mốc.** Đặt `music.lyricsFile` thành đường dẫn tới tệp UTF-8 `.lrc`. Mỗi dòng kết thúc khi có mốc tiếp theo, dòng cuối kết thúc khi hết bài. Đặt mốc trống để chừa đoạn nhạc dạo. Ví dụ dòng đầu dưới đây hát hai lần, ở 0,5 và 4,5 giây.

   ```text
   [00:00.50][00:04.50]Mưa rơi tí tách
   [00:02.00]Bé nghe bên thềm
   [00:03.50]
   [00:06.00]
   ```

   Bộ đọc hỗ trợ [LRC cơ bản](https://www.quicklrc.com/subtitle-formats/lrc), phần lẻ 1–3 chữ số, mốc lặp và `[offset:+100]` để hiện lời sớm 100 mili giây. Tránh cú pháp LRC từng từ trong dấu nhọn. Với mốc từng tiếng, dùng `words`.
3. **Lời chưa có mốc.** Dùng `music.lyricsFile` trỏ tới tệp UTF-8 `.txt` theo hướng dẫn nhập bài bên trên. Khi không bật căn theo audio, kit chia theo số tiếng, phách và phân đoạn.
4. **Chỉ có nhạc.** Có thể đặt `music.whisperModel` thành đường dẫn thư mục model Whisper đa ngôn ngữ định dạng CTranslate2 đã có sẵn trên máy. Bỏ `music.lyricsFile`, đặt `lyrics` thành `[]` và cung cấp `audio`. Nhánh này cần gói Python tùy chọn [faster-whisper](https://github.com/SYSTRAN/faster-whisper), dùng CPU int8 và yêu cầu mốc từng từ cho tiếng Việt. Kit yêu cầu sẵn `model.bin`, `config.json`, `tokenizer.json` cùng các tệp cần thiết của model, truyền `local_files_only=True` và kiểm tra tokenizer để tránh [nhánh lấy tokenizer từ mạng](https://github.com/SYSTRAN/faster-whisper/blob/master/faster_whisper/transcribe.py). Kit không cài hay tải model. Cần kiểm lại lời hát có nhạc đệm, bè và đoạn dạo vì nhận dạng có thể sai. Kiểm thử tự động chỉ mô phỏng API này.

## Chỉnh khẩu hình

Chẳng hạn với một câu ngắn, có thể căn thủ công và sửa riêng miệng tròn cuối câu.

```json
{
  "music": {"singer": "may"},
  "lyrics": [{
    "start": 1, "end": 2.5, "text": "Bé ơi",
    "words": [
      {"start": 1.08, "end": 1.54, "text": "Bé"},
      {"start": 1.61, "end": 2.42, "text": "ơi"}
    ]
  }],
  "mouthCues": [{"actor": "may", "start": 1.61, "end": 2.02, "shape": "o"}]
}
```

Khi tắt `lipSync` và thiếu `words`, quy trình cũ chia đều thời gian trong câu theo khoảng trắng. Khi bật, kit chọn dáng `wide`, `o` hoặc `open` theo nguyên âm của từng tiếng, có khoảng khép cho âm lặp. Đây là các dáng vẽ rời phục vụ hoạt hình 2D. Hãy xem riêng các cảnh cận miệng và nốt ngân dài.

Kiểm thử từ gốc repo bằng `python -B -m unittest kit.test.test_music_lyrics -v`.
