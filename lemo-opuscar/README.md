# Lemo-Opuscar

Đầu nối độc lập cho [Lemo-Opuscar của Lemomo](https://github.com/lemomo-ai/lemo-opuscar). Python 3.10+ đủ để tạo một hồ sơ và kiểm tra đường dẫn. Đầu nối không cài đặt hay phân phối lại thư viện, plugin, mô hình, nhạc, phim mẫu hoặc tài liệu bên ngoài.

## Chuẩn bị cục bộ

Từ gốc CreorKit, chạy lệnh sau với thông tin đã xác nhận.

```sh
python tools/new_video.py thien-nhien --mode lemo-opuscar --channel "Tên kênh" --brief "Kể chuyện mùa xuân bằng đồ họa giấy"
```

Lệnh tạo `videos/thien-nhien/creorkit.json` nhận diện engine và `brief.json` chứa tên kênh, tên dự án và mô tả. Dự án đã có sẽ được giữ nguyên. Không cần Claude, không truy cập mạng. Chạy `python lemo-opuscar/adapter.py --help` để xem lựa chọn.

## Dùng với agent

**Codex hoặc agent hiện tại** có thể đọc hai tệp cục bộ, chọn phong cách với người dùng và tham khảo [quy trình của thư viện](https://github.com/lemomo-ai/lemo-opuscar/blob/main/AGENTS.md) từ bản clone đã có. Dùng thư mục dự án CreorKit làm nơi lưu kết quả. Kiểm tra riêng công cụ cho từng phong cách. Nếu chưa có thư viện, báo phần còn thiếu. Không tự tìm cách thay engine.

**Claude Code** có thể mở một phiên tương tác. Đầu nối dùng cách [khởi động Claude với yêu cầu ban đầu](https://code.claude.com/docs/en/cli-reference). Chỉ dùng sau khi đã đồng ý đưa dữ liệu của dự án cho Claude. Agent có thể đọc tệp và sử dụng tài khoản Claude hiện tại. Hãy kiểm tra quyền, chi phí và các tệp riêng trước khi chạy.

```sh
python lemo-opuscar/adapter.py --check --clone "/duong-dan/lemo-opuscar"
python lemo-opuscar/adapter.py thien-nhien --run --clone "/duong-dan/lemo-opuscar"
```

- Chọn vị trí bản clone đáng tin cậy qua `--clone`, biến `LEMO_OPUSCAR_HOME`, hoặc mặc định `~/lemo-opuscar`. `--check` trả JSON và mã 0 khi tìm thấy các thư mục, tệp cần thiết và lệnh Claude. Mã 1 báo thiếu. Trên Windows chọn chương trình Claude gốc dạng EXE. Kiểm tra này không chạy Claude, xác minh đăng nhập, phiên bản, tính toàn vẹn hay khả năng dựng của từng kiểu phim.
- `--run` chỉ mở Claude khi kiểm tra đạt. Khi tiếp tục dự án, chỉ truyền slug và tùy chọn chạy, không truyền lại tên kênh hay mô tả. Cũng có thể thêm `--run` vào lệnh khởi tạo mới. Không tự bỏ qua quyền xác nhận của Claude. Kết quả trả về là mã thoát của phiên. Kiểm tra riêng tệp phim, độ dài, độ phân giải và âm thanh.
- [Plugin chính thức](https://github.com/lemomo-ai/lemo-opuscar/blob/main/plugin/skills/lemo-opuscar/SKILL.md) có quy trình tự lấy thư viện và phụ thuộc. Đầu nối không tự khởi động plugin hoặc script cài đặt. Chỉ dùng tài nguyên được phép và đọc [giấy phép cho từng loại nội dung](https://github.com/lemomo-ai/lemo-opuscar/blob/main/LICENSE) trước khi sử dụng hay phân phối.

## Kiểm thử độc lập

```sh
python -B -m unittest discover -s lemo-opuscar/test
```

Các bài thử giả lập bản clone và CLI, không cần tài khoản, kết nối mạng hay cài hai engine còn lại.
