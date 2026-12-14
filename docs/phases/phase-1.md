# Giai đoạn 1: MVP (đang làm)

Mục tiêu: giáo viên tải tài liệu, soát OCR, sinh giáo án và bài tập, duyệt rồi giao cho học sinh làm trên app. Mô tả và tiêu chí nghiệm thu từng task ở `PLAN.md`, mục "Giai đoạn 1".

| Task                           | Trạng thái    | Cần trước khi bắt đầu                                                             | PR  |
| ------------------------------ | ------------- | --------------------------------------------------------------------------------- | --- |
| T1.1 Bộ tài liệu kiểm thử      | Chờ chủ dự án | 20 đến 30 trang mẫu kèm bản chép đúng, đặt trong `eval/data/` (không đưa lên git) |     |
| T1.2 Tải lên và thư viện       | Chưa bắt đầu  | Tạo bucket R2                                                                     |     |
| T1.3 Tiền xử lý và trích xuất  | Chưa bắt đầu  | T1.1, T1.2; khóa Claude API để chạy `pnpm eval:ocr`                               |     |
| T1.4 Quét tài liệu trên mobile | Chưa bắt đầu  | T1.2; Expo development build, điện thoại thật                                     |     |
| T1.5 Màn hình soát OCR         | Chưa bắt đầu  | T1.3                                                                              |     |
| T1.6 Phân tích và chia đoạn    | Chưa bắt đầu  | T1.5; Vectorize                                                                   |     |
| T1.7 trở đi                    | Chưa bắt đầu  | Xem `PLAN.md`                                                                     |     |

Có thể làm trước T1.1 mà không cần dữ liệu của bạn: T1.2 (tải lên R2, thư viện tài liệu, phát hiện file trùng bằng băm).

Khi một task xong: đổi trạng thái, ghi PR và kết quả nghiệm thu như `phase-0.md`.
