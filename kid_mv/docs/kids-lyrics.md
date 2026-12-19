# Căn lời và khẩu hình tiếng Việt

## Nhập bài Suno

Dùng [môi trường phân tích nhạc](kids-music.md) và [quy trình Director](director/README.md). Từ gốc repo trên Windows, chọn Python có librosa.

```powershell
$py = (Resolve-Path kid_mv/kit/.venv-music/Scripts/python.exe).Path
& $py kid_mv/tools/new_video.py bai-moi --channel "Tên kênh đã xác nhận" --audio "bai.wav" --lyrics "loi.txt" --director
Set-Location videos/bai-moi
```

Mặc định của dự án nhập mới là `music.lipSync = {"enabled":true,"policy":"sources"}`. Viết `"lipSync":true` cũng dùng chính sách này. Kit căn mốc từng tiếng để điều khiển lời, hành động và phách. Claude/Codex nghe bản thu để xác nhận ai đang phát âm trong câu chuyện. Khi chỉ có giọng hát nền, nhạc nền hoặc chưa rõ nguồn, nhân vật giữ miệng nghỉ và vẫn có thể mỉm cười, lắng nghe hay nhìn theo hành động.

## Phân loại âm thanh

1. Đọc `director-brief.json` và `lip-sync.json`. Nghe từng lượt hát đối đáp, điệp khúc, đoạn dạo, thoại, tiếng cười, tiếng kêu và hiệu ứng trùng lời. Dùng bản tách giọng hoặc hiệu ứng nếu người dùng cung cấp. Đỉnh âm lượng, từ tượng thanh, `singer`, tên được nhắc trong lời và vai đang đứng ở giữa khung đều chưa đủ để xác định nguồn.
2. Điền `voiceEvents` vào `direction.json` hoặc `song.json` ở cấp ngoài cùng. Hai danh sách được nối theo thứ tự bài rồi đến đạo diễn. Chỉ ghi mỗi âm một lần. Ví dụ sau có một dòng hát nền, một câu do bạn Mây hát, một tiếng vịt thật chồng lên nhạc và một câu thoại riêng.

```json
{
  "voiceEvents": [
    {"line":1,"source":"song"},
    {"line":2,"source":"character_song","emitter":"may","origin":"mouth","visible":true,"status":"confirmed"},
    {"start":2.14,"end":2.34,"source":"animal_call","shape":"o","emitter":"duck","origin":"mouth","visible":true,"status":"confirmed"},
    {"line":3,"text":"Ai đó?","source":"dialogue","emitter":"may","origin":"mouth","visible":true,"status":"confirmed"}
  ]
}
```

3. Mỗi mục chọn một `line` từ 1, thêm `word` từ 1 nếu chỉ có một tiếng hoặc đổi người nói giữa câu. Trường `text` tùy chọn chặn nhầm mốc khi đổi lời, phải khớp nguyên câu hoặc nguyên tiếng. Với âm thanh riêng dùng `start` và `end` theo giây tuyệt đối, kể cả phần dạo. Có thể dùng mốc này khi không có lời. Mỗi mốc riêng có một dáng `shape` trong `open`, `wide`, `o`. Chia mốc khi nhân vật quay lưng hoặc bị che miệng. Không chuyển lời sang vai khác khi đổi góc máy.
4. Bốn nguồn đầu trong bảng được điều khiển miệng. Cần đủ `emitter` trỏ đến một ID trong `cast`, `origin:"mouth"`, `visible:true` và `status:"confirmed"`. Khi chưa chắc, dùng `source:"unknown"` hoặc `status:"pending"`, nghe và xem lại trước khi xác nhận.

| Nguồn | Cách xử lý |
|---|---|
| `character_song` | Hát nhập vai trên hình, kể cả vai hát tiếng tượng thanh. Gán theo dòng hoặc từng tiếng khi có đổi vai. |
| `dialogue` | Thoại trực tiếp. Theo âm tiết đã căn của dòng hoặc từ. |
| `animal_call` | Tiếng con vật thật của vai đó. Ví dụ tiếng vịt riêng giữa hai câu hát. |
| `vocal_effort` | Cười, ngáp hoặc cảm thán thành tiếng. |
| `song`, `narration`, `offscreen`, `other_fx`, `unknown` | Giữ miệng nghỉ. Bao gồm giọng nền hát “quạc quạc”, người kể, lời ngoài hình, tiếng cánh ong và các nguồn chưa rõ. |

5. Hai vai có thể phát âm đồng thời nếu có hai nguồn. Một âm thanh không tự mở miệng cho cả đàn. Các mốc cùng vai không được chồng nhau. `vocal:false` trên dòng, từ hoặc beat tắt tự động cho lời tương ứng. Tiếng kêu riêng vẫn có thể trùng mốc bài hát. `mouthCues` thủ công ưu tiên trên phần giao nhau của đúng vai. Mỗi dáng mở thủ công phải nằm trọn trong một âm tiết hoặc hiệu ứng đã xác nhận.

### Phân vai trong bài hát

Đọc lời theo từng lượt hỏi và đáp, đối chiếu giọng với hành động đã chọn. Khi bé hát gọi mẹ, người hát là bé. Nếu người kể hát về bé, dùng `song`. Cùng một ca sĩ có thể hát thay nhiều vai. Khi hai nhân vật cùng hát một câu, khai báo hai mục `character_song` với hai `emitter`. Nếu họ luân phiên trong câu, gán từng `word` cho đúng người và kiểm tra cả những tiếng còn lại. Không gán thêm toàn dòng cho cùng một người đã có mốc từ.

Với âm ngân như “meo”, khẩu hình chuyển từ mở sang tròn môi trong một tiếng. Khoảng nghỉ giữa các tiếng tách riêng từng lần hát. Có thể chỉ định `shape` khi cần giữ dáng vẽ riêng.

## Kiểm tra và chỉnh mốc

Chạy lại từ thư mục bài mỗi khi sửa lệnh diễn.

```powershell
& $py ../../kid_mv/kit/music_timeline.py
node ../../kid_mv/kit/kids_qa.mjs --strict
```

- Đọc `lip-sync.json`. `unassignedLines` liệt kê câu chưa có khai báo theo dòng. `sourceReview` nêu mốc chờ xác nhận. `reviewLines` dành cho ranh giới âm học cần nghe lại. `confidence` đo mức rõ tín hiệu. `events` chỉ chứa âm đã cấp cho nhân vật. Mốc riêng có `line:0` và `voiceIndex` từ 0 trong danh sách hợp nhất. Nhập `markers.tsv` vào Audacity để xem nhãn. Khi tắt đồng bộ, bỏ qua báo cáo cũ.
- Đối chiếu `singingLines` theo từng vai với `backgroundSongLines` trong `lip-sync.json`. Xem `unassignedWords` khi một dòng mới được gán một phần. Nếu Director báo `check-background-song`, kiểm tra có bỏ sót hát nhập vai không. Bài chỉ có lời kể trên nền nhạc có thể giữ nguyên.
- Kiểm tra `director-review.json` và `kids-qa.json`. Cần nghe và xem cả đoạn chuyển vai. QA lấy mẫu hình, kiểm miệng ở âm đã xác nhận và cảnh báo `mouth-without-source` nếu miệng mở khi thiếu nguồn. QA không tự nhận dạng ai đang nói qua bản phối.
- Mọi vai tự vẽ cần đăng ký vào `cast`. Dùng `lipAt(id,t)` trong `Kids.stage` với giây tuyệt đối. `pose` nhận dáng miệng ở tham số thứ năm và `a.mouth`. Không tạo mốc riêng bằng phách, sin hoặc thời gian cục bộ của động tác.
- Điều chỉnh thời gian ước lượng trong `song.json` bằng mẫu sau. Giữ mọi trường khác của bài. Số dòng, số từ bắt đầu từ 1. Mốc không được chồng tiếng bên cạnh. Nếu đã có `words` thủ công, sửa trực tiếp trong đó. Nếu cả ranh giới câu sai, sửa LRC hoặc `lyrics` có mốc. Giữ nguyên tệp lời gốc.

```json
{
  "music": {
    "lipSync": {
      "enabled": true,
      "policy": "sources",
      "corrections": [{"line":3,"word":2,"text":"đó?","start":8.32,"end":8.47}]
    }
  }
}
```

## Dự án cũ và chuyển đổi

- Đặt `music.lipSync` thành `false` hoặc `{"enabled":false}` để tắt toàn bộ khẩu hình trong kit, bao gồm mốc cũ. Khi bỏ hẳn khóa này, bộ dựng giữ hành vi trước khi có tính năng tự căn, có thể còn nhép theo `music.singer`.
- Muốn tái hiện cách gán mỗi âm tiết cho người hát của bản tự căn cũ, chọn `{"enabled":true,"policy":"legacy"}`. Giữ nguyên `corrections` đã duyệt. Không dùng chính sách này cho bài mới. Mốc người hát cũ không thể xác nhận âm thanh trực tiếp.
- Từ gốc repo, chạy `python kid_mv/tools/review_voice.py videos/<slug>/timeline.json` để xem JSON trên màn hình. Lệnh chỉ đọc. Với cấu trúc cũ có `at/end` bằng mili giây, nó đổi sang giây và tách `title`, `lead`, `tail`, `call` khỏi nhóm hiệu ứng. Với `start/end` của Director, đơn vị đã là giây. Mọi đề xuất đều chờ duyệt.
- Trên bản sao, nghe từng mốc, thêm hiệu ứng còn thiếu, sửa vai và xác nhận theo quy tắc trên. Kiểm tra `mouthCues`, `vocalEvents`, script tạo mốc và cả `scene.js` có tự ghi đè hay đồng bộ chim phụ. Giữ lại mốc tay phù hợp. Bật chính sách `sources` khi đã chuyển đổi. Tạo lại timeline và kiểm tra trước khi thay bản cũ.

## Cơ chế căn mốc

- **TXT** cần đủ mỗi câu một dòng, kể cả câu lặp. Kit tìm các đoạn có tín hiệu nổi bật, khoảng nghỉ và phách để ước lượng ranh giới câu. Nhãn riêng dòng như `[Verse]` được bỏ qua khi tính mốc.
- **LRC và mốc tay** giữ nguyên giới hạn câu. Mốc `words` đã đặt sẽ được giữ nguyên. Các tiếng còn lại được căn theo bản thu. Nếu thiếu audio, kit đánh dấu ước lượng.
- **Căn từng tiếng** dùng NumPy, SciPy và SoundFile ngay trên máy. Kit phân tích phổ mỗi 10 ms, giảm phần nhạc trải rộng hai kênh, tìm thời điểm âm thanh tăng và giảm rồi dùng quy hoạch động để chọn các mốc tăng dần. Các câu cùng độ dài và số tiếng giúp ước lượng nhịp lặp. Từ gốc luôn được giữ. Độ phân giải 10 ms là bước lấy mẫu, độ chính xác còn phụ thuộc bản phối. Xem [cách SciPy tìm đỉnh](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html).
- **Giới hạn** gồm tiếng đệm lớn, hát bè, nhạc cụ nằm ở giữa hai kênh, đoạn đọc tự do và câu Suno tự lặp thêm. Những tiếng ngoài tệp lời, chẳng hạn tiếng kêu hiệu ứng, có thể bổ sung bằng `voiceEvents`. Không cần tải model hay chạy Whisper khi đã có lời.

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

Kiểm thử từ thư mục `kid_mv` bằng `python -B -m unittest kit.test.test_music_lips kit.test.test_music_sync kit.test.test_review_voice` và `node --test kit/test/lips.test.mjs kit/test/review-mouth.test.mjs`.
