# AI Generator Quiz

Website tạo câu hỏi trắc nghiệm tự động từ nội dung bài học bằng AI (Node.js + Express, giao diện HTML/CSS/JavaScript thuần).

## Cấu trúc thư mục

```
ai-quiz/
├── server.js            # Backend Express: API + phục vụ giao diện
├── lib/
│   ├── generator.js     # Gọi AI, kiểm tra/chuẩn hóa câu hỏi, xử lý lỗi
│   └── demo.js          # Bộ câu hỏi mẫu cho chế độ DEMO
├── public/
│   ├── index.html       # Giao diện
│   ├── css/style.css    # Kiểu dáng (responsive)
│   └── js/app.js        # Xử lý chức năng phía trình duyệt
├── package.json
├── .env.example         # Mẫu cấu hình API key
└── README.md
```

## Cài đặt và chạy trên Windows

1. Cài **Node.js bản LTS (từ 18 trở lên)** tại https://nodejs.org rồi khởi động lại máy nếu được yêu cầu.
2. Mở thư mục `ai-quiz`, bấm vào thanh địa chỉ của File Explorer, gõ `cmd` rồi Enter để mở Command Prompt tại đúng thư mục.
3. Cài thư viện (chỉ làm một lần):
   ```
   npm install
   ```
4. Tạo file cấu hình:
   ```
   copy .env.example .env
   ```
5. Chạy website:
   ```
   npm start
   ```
6. Mở trình duyệt vào **http://localhost:3000**. Dừng server bằng `Ctrl + C`.

Nếu chưa làm bước cấu hình API key, website tự chạy ở **chế độ DEMO** (xem bên dưới).

## Cấu hình API key (AI thật)

Website dùng Anthropic API (Claude).

1. Đăng ký tài khoản và tạo API key tại https://console.anthropic.com (mục API Keys). Tài khoản cần có số dư để gọi API.
2. Mở file `.env` bằng Notepad và điền:
   ```
   ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
   ANTHROPIC_MODEL=claude-sonnet-5-5
   PORT=3000
   ```
3. Lưu file, dừng server (`Ctrl + C`) và chạy lại `npm start`. Thanh thông báo trên website sẽ chuyển sang "AI đã sẵn sàng".

API key chỉ nằm trong file `.env` ở phía server, không có trong mã nguồn giao diện. Không chia sẻ file `.env` và không đưa lên GitHub (đã có trong `.gitignore`).

## Chế độ DEMO

Khi không có `ANTHROPIC_API_KEY`, website trả về bộ câu hỏi mẫu về "Quang hợp ở thực vật". Đây là **dữ liệu mô phỏng, không phải kết quả AI thực tế** và không liên quan đến tài liệu bạn nhập; website hiển thị cảnh báo này ở thanh trên cùng, thông báo sau khi tạo và nhãn "Dữ liệu mô phỏng" trong bài làm. Bộ mẫu có 12 câu một đáp án và 8 câu nhiều đáp án.

## Chức năng

- Nhập/dán nội dung, tải lên PDF hoặc TXT (đọc ở server, tối đa 10MB), nút xóa, kiểm tra độ dài (200 đến 60.000 ký tự).
- Tùy chỉnh: 5/10/15/20 câu; độ khó Dễ/Trung bình/Khó/Hỗn hợp; một hoặc nhiều đáp án đúng; phạm vi kiến thức; chế độ "Chỉ dựa trên tài liệu".
- AI tạo câu hỏi 4 phương án kèm đáp án, giải thích, chủ đề, độ khó, mức nhận thức; server loại bỏ câu sai định dạng hoặc trùng lặp.
- Làm bài dạng thẻ: thanh tiến độ, trước/sau, đánh dấu xem lại, bảng chọn câu, đồng hồ đếm ngược tùy chọn (hết giờ tự nộp).
- Chế độ **Kiểm tra** (xem đáp án sau khi nộp) và **Học tập** (xem giải thích ngay sau mỗi câu).
- Sửa câu hỏi/đáp án, tạo lại từng câu.
- Kết quả: điểm /10, số câu đúng/sai, tỷ lệ hoàn thành, thời gian, chi tiết từng câu có giải thích, gợi ý chủ đề cần ôn; làm lại, tạo bộ mới, về trang chủ.
- Lịch sử bộ câu hỏi trong phiên (lưu bằng sessionStorage, đóng tab sẽ mất).

## Chấm điểm

Câu nhiều đáp án chỉ được tính đúng khi chọn đúng và đủ tất cả đáp án đúng. Điểm = số câu đúng / tổng số câu × 10.

## Xử lý sự cố

| Thông báo | Cách xử lý |
|---|---|
| Không kết nối được tới máy chủ | Chưa chạy `npm start` hoặc đã tắt cửa sổ lệnh. |
| API key không hợp lệ | Kiểm tra lại key trong `.env`, lưu file rồi chạy lại server. |
| Dịch vụ AI quá tải / hết hạn mức | Đợi vài phút, hoặc kiểm tra số dư tài khoản API. |
| AI phản hồi quá lâu | Giảm số câu hoặc rút gọn tài liệu. |
| Không trích xuất được chữ từ PDF | PDF dạng ảnh scan; hãy dán nội dung thành văn bản. |
| Cổng 3000 đã được dùng | Đổi `PORT` trong `.env` (ví dụ 3001). |

Lưu ý: câu hỏi do AI tạo có thể chưa chính xác, nên đối chiếu với tài liệu gốc và dùng chức năng sửa/tạo lại khi cần.
