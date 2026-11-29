# Ôn Tập Trắc Nghiệm — Laravel & Pháp Luật

Ứng dụng web tĩnh (HTML / CSS / JavaScript thuần, không cần backend hay cài đặt thư viện) giúp ôn tập trắc nghiệm nhanh, trực quan và lưu tiến độ tự động ngay trên trình duyệt.

## Nội dung ngân hàng câu hỏi

| Môn học | Số lượng | Chi tiết |
| :--- | :---: | :--- |
| **Laravel — Ngân hàng trắc nghiệm** | **484 câu** | Trắc nghiệm kiến thức Laravel (Route, Middleware, Authentication, Authorization, Gates & Policies, Blade, Controller, Eloquent...) kèm giải thích chi tiết |
| **Laravel — Đề ôn tập lý thuyết** | **25 đề thi viết** | 25 đề ôn tập tự luận Laravel (mỗi đề 2 câu, 4 ý) kèm lời giải mẫu chuẩn mã nguồn & đánh dấu tiến độ đã ôn |
| **Laravel — Thi thử 90 phút** | **6 đề cố định + Ngẫu nhiên** | Gồm **Đề thi mẫu gốc** (30 câu trắc nghiệm + 2 câu tự luận) và **5 đề thi thử** rút phân tầng từ ngân hàng 484 câu, kèm chế độ sinh đề thi thử ngẫu nhiên không giới hạn, đồng hồ 90 phút & chấm điểm /10 |
| **Pháp luật Đại cương** | **146 câu trắc nghiệm** | Chia theo 3 chuyên đề: **Bộ luật Dân sự** (42 câu), **Pháp luật Hành chính** (52 câu), **Bộ luật Hình sự** (52 câu), bao gồm cả các câu **Đúng / Sai** (6 câu) |
| **Thảo luận Pháp luật** | **13 tình huống** | Câu hỏi tình huống & tự luận kèm nút bật/tắt gợi ý trả lời chi tiết |

## Tính năng nổi bật

- **2 môn ôn tập độc lập**: Chuyển đổi nhanh giữa **Laravel** và **Pháp luật**, lưu tiến độ riêng cho từng môn.
- **2 chế độ làm bài**:
  - **Theo thứ tự**: Ôn lần lượt từ câu đầu đến câu cuối.
  - **Ngẫu nhiên câu**: Xáo trộn đề bằng thuật toán Fisher-Yates, có nút trộn lại bất kỳ lúc nào.
- **2 kiểu hiển thị**: Chế độ **Từng câu** (hỗ trợ phím tắt) và chế độ **Danh sách** (phân trang 20 câu/trang).
- **Chấm điểm tức thì, giải thích & Mẹo học thuộc nhanh**: Chọn đáp án hiện ngay đúng/sai kèm giải thích chi tiết và hộp **🧠 Mẹo nhớ nhanh** (cho đủ toàn bộ 773 câu/ý ở cả hai môn). Có thể bấm **🧠 Xem mẹo nhớ** (phím `M`) trên từng câu hoặc bật **🧠 Mẹo nhớ: Bật** trên thanh công cụ để học thuộc nhanh toàn bộ danh sách.
- **Bộ lọc & tìm kiếm**: Lọc theo *Tất cả / Chưa làm / Làm sai / Làm đúng*, bảng **Mục lục** nhảy nhanh tới từng câu, tìm kiếm theo từ khóa.
- **Tự động lưu tiến độ**: Dùng `localStorage`, tải lại trang không mất kết quả.
- **Giao diện Sáng / Tối (Dark Mode)** và tối ưu hiển thị trên cả máy tính lẫn điện thoại.
- **Phím tắt (ở chế độ Từng câu)**: Nhấn `A`, `B`, `C`, `D` (hoặc `1`–`4`) để chọn đáp án; `M` để bật/tắt mẹo nhớ; `←` / `→` để chuyển câu.

## Cấu trúc thư mục

```text
.
├── index.html                  # Trang chính của ứng dụng
├── README.md                   # Tài liệu giới thiệu dự án
├── .gitignore                  # Loại trừ file PDF gốc & file hệ thống khi đẩy lên GitHub
├── css/
│   └── style.css               # Giao diện sáng/tối và responsive
└── js/
    ├── app.js                  # Logic làm bài, thống kê, bộ lọc, lưu localStorage
    └── data/
        ├── laravel-questions.js     # Ngân hàng 484 câu hỏi trắc nghiệm Laravel
        ├── laravel-theory-exams.js  # 25 đề ôn tập thi viết lý thuyết Laravel kèm lời giải mẫu
        ├── laravel-mock-exams.js    # Đề thi mẫu gốc & 5 đề thi thử chuẩn 90 phút
        ├── law-questions.js         # Ngân hàng 146 câu trắc nghiệm & 13 câu thảo luận Pháp luật
        └── memory-tips.js           # 773 mẹo học thuộc nhanh cho toàn bộ câu hỏi & đề tự luận
```

## Cách sử dụng

### 1. Chạy trực tiếp trên máy tính
Mở trực tiếp file `index.html` bằng bất kỳ trình duyệt nào (Chrome, Edge, Firefox, Safari...) — không cần cài Node.js hay máy chủ web.

### 2. Triển khai lên GitHub Pages
1. Tạo repository mới trên GitHub và đẩy toàn bộ mã nguồn (`index.html`, `README.md`, `.gitignore`, `css/`, `js/`) lên nhánh `main`.
2. Vào **Settings** → **Pages**.
3. Ở mục **Build and deployment** → **Source**, chọn **Deploy from a branch**.
4. Chọn nhánh `main` và thư mục `/ (root)` → nhấn **Save**.
5. Đợi khoảng 1–2 phút, truy cập đường link GitHub Pages được cấp để làm bài trực tuyến trên mọi thiết bị.
