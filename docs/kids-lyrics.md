# Căn lời và khẩu hình tiếng Việt

Xem [cách kích hoạt môi trường phân tích](kids-music.md) khi dùng librosa, Whisper hoặc FFmpeg đi kèm. Kiểm thử tự động mô phỏng API Whisper. Phép thử riêng với model Base cục bộ trên nhạc có bè chưa thu được lời đáng tin cậy.

Trong [quy trình MV](kids-mv.md), thêm các trường sau vào `song.json` của bài. Đặt `lyrics` thành mảng rỗng nếu dự án vẫn còn lời của bài mẫu. Thay `may` bằng ID người hát đã khai báo trong `cast`.

```json
{
  "music": {"lyricsFile": "loi.lrc", "singer": "may"},
  "lyrics": []
}
```

Chạy `python ../../kit/music_timeline.py` trong thư mục bài. Kiểm tra `lyricsSource`, `lyrics[].words`, `mouthCues` và `musicWarnings` trong `timeline.json`. Bỏ `music.singer` nếu chỉ cần lời. Mỗi lần chạy sẽ tạo lại timeline. Hãy ghi chỉnh sửa lâu dài vào `song.json` hoặc tệp lời.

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
3. **Lời chưa có mốc.** Dùng `music.lyricsFile` trỏ tới tệp UTF-8 `.txt` mỗi câu một dòng. Tự bỏ dòng trống và nhãn đứng riêng như `[Chorus]`. Kit ước lượng độ dài từ số tiếng, ưu tiên ranh giới đoạn và phách khi đủ mốc, bỏ qua đoạn đầu và cuối có năng lượng bằng 0. Cách này chưa xác định lúc giọng hát thực sự xuất hiện. Hãy nghe lại và chỉnh đoạn dạo, câu lặp hoặc khoảng ngân.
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

Nếu thiếu `words`, thời gian câu được chia đều theo khoảng trắng. Bộ mã chọn dáng miệng theo chữ viết, dùng `rest` ở một số phụ âm đầu, rồi `wide`, `o`, `smile` hoặc `open` và thêm một khoảng nhả ngắn ở tiếng đủ dài. Đây là gợi ý diễn hoạt, chưa đo âm vị trực tiếp từ sóng âm. Chỉnh miệng ở cận cảnh, nguyên âm đôi, bè và nốt ngân. Các mốc `mouthCues` đặt tay luôn thắng trên phần thời gian giao nhau, các vai khác giữ nguyên. Mỗi bài có một vai tạo khẩu hình tự động. Ca sĩ phụ cần mốc riêng.

Kiểm thử từ gốc repo bằng `python -B -m unittest kit.test.test_music_lyrics -v`.
