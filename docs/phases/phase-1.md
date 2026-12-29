# Giai đoạn 1: MVP (đang làm)

Mục tiêu: giáo viên tải tài liệu, soát OCR, sinh giáo án và bài tập, duyệt rồi giao cho học sinh làm trên app. Mô tả và tiêu chí nghiệm thu từng task ở `PLAN.md`, mục "Giai đoạn 1".

| Task                              | Trạng thái                 | Cần trước khi bắt đầu                                                             | PR                                                               |
| --------------------------------- | -------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| T1.1 Bộ tài liệu kiểm thử         | Chờ chủ dự án              | 20 đến 30 trang mẫu kèm bản chép đúng, đặt trong `eval/data/` (không đưa lên git) |                                                                  |
| T1.2 Tải lên và thư viện          | Xong                       | Tạo bucket R2 trước khi deploy                                                    | [#10](https://github.com/MichelDevWeb/cts-english-tutor/pull/10) |
| T1.3 Tiền xử lý và trích xuất     | Chưa bắt đầu               | T1.1, T1.2; khóa Claude API để chạy `pnpm eval:ocr`                               |                                                                  |
| T1.4 Quét tài liệu trên mobile    | Chưa bắt đầu               | T1.2; Expo development build, điện thoại thật                                     |                                                                  |
| T1.5 Màn hình soát OCR            | Chưa bắt đầu               | T1.3                                                                              |                                                                  |
| T1.6 Phân tích và chia đoạn       | Chưa bắt đầu               | T1.5; Vectorize                                                                   |                                                                  |
| T1.7 Schema nội dung              | Xong                       |                                                                                   | [#11](https://github.com/MichelDevWeb/cts-english-tutor/pull/11) |
| T1.8 đến T1.10                    | Chưa bắt đầu               | T1.6; khóa Claude API                                                             |                                                                  |
| T1.11 Xuất Word và PDF            | Xong một phần              | Nút xuất giáo án cần trình soạn T1.10                                             | PR riêng (sau #15)                                               |
| T1.12 Ngân hàng câu hỏi, giao bài | Xong (thiếu thông báo đẩy) | Câu hỏi thật đến từ T1.9, T1.10; tạm dùng câu mẫu                                 | [#13](https://github.com/MichelDevWeb/cts-english-tutor/pull/13) |
| T1.13 Trình làm bài               | Xong                       |                                                                                   | PR riêng (sau #13)                                               |
| T1.14 Kết quả và tiến độ          | Xong                       |                                                                                   | PR riêng (sau #14)                                               |
| T1.15 Phát hành thử               | Chưa bắt đầu               | Tài khoản Cloudflare (`wrangler login`), EAS, Apple/Google, 3 học sinh thật       |                                                                  |

Có thể làm trước T1.1 mà không cần dữ liệu của bạn: không còn task nào trong 1A/1B; T1.8 cần T1.6 và khóa Claude API.

## T1.2 Tải lên và thư viện (xong 15/12/2026, PR #10)

Nghiệm thu:

- PDF 50 trang, 41,6 MB tải lên thành công qua trang web (`pnpm dev`, R2 local của `wrangler dev`), qua proxy `/api` của web, khoảng 1 giây trên máy local; mở lại tệp qua `GET /api/documents/:id/files/0` đúng 41.563.899 byte.
- Tải lại cùng tệp: nhận ra trùng bằng SHA-256 trước khi gửi byte nào, báo tên tài liệu đã có. Trùng tính theo từng giáo viên.
- Byte không khớp SHA-256 đã khai: R2 từ chối, API trả 400 `checksum_mismatch` (thử cả với R2 local của wrangler).
- Gắn lớp và Unit (Unit phải thuộc đúng lớp), danh sách có trạng thái, tìm theo tên, lọc theo lớp và trạng thái.
- 14 test API mới (tải lên, trùng, sai băm, thiếu tệp, kiểm tra đầu vào, tìm kiếm, token) và 4 test quyền truy cập; 5 test schema trong `packages/shared`.

Còn thiếu (ghi trong `TODO.md`): xoá tài liệu; dọn tệp tải lên dở; tìm kiếm chưa gộp chữ hoa/thường có dấu; tải lên từ mobile là T1.4.

Khi một task xong: đổi trạng thái, ghi PR và kết quả nghiệm thu như `phase-0.md`.

## T1.7 Schema nội dung (xong 15/12/2026, PR #11)

Nghiệm thu:

- Test round-trip (parse, ghi JSON như trong D1, parse lại, so khớp) cho giáo án CV 5512, giáo án gia sư, bảng ngữ pháp, danh sách từ vựng, bộ bài tập và từng dạng trong 11 dạng câu hỏi.
- Một giáo án CV 5512 mẫu viết tay (Tiếng Anh 6, Unit 1, Getting Started) qua được schema: `packages/shared/src/content/fixtures.ts`. Giáo án mẫu của chính bạn chưa có: thêm vào cùng file khi có (ghi trong `TODO.md`).
- Chuyển sang JSON Schema cho structured outputs bằng `betaZodOutputFormat` của SDK: test kiểm tra gốc là object, không đệ quy, mọi object đóng (`additionalProperties: false`), mọi khóa bắt buộc, không còn từ khóa API không nhận.
- Luật toàn vẹn câu hỏi kiểm ngay trong schema: trắc nghiệm có đúng một đáp án nằm trong các phương án, phương án không trùng, số chỗ trống bằng số đáp án, phần gạch chân nằm trong câu hoặc từ.

## T1.12 Ngân hàng câu hỏi và giao bài (23/12/2026, PR #13)

Nghiệm thu:

- Giao một bộ 5 câu cho 3 học sinh: chạy `pnpm dev`, nạp 11 câu mẫu (`seed-sample-questions`), giáo viên chọn câu ở `/teacher/questions`, tạo bộ, giao cho 3 em kèm hạn nộp ở `/teacher/sets/:id`. Cả 3 em thấy bài trong Hôm nay trên web (khung 360x640, không tràn ngang) và trong app (bản web của Expo, 360x640). Không có lỗi console. Test API cùng kịch bản.
- Lọc theo lớp, Unit, dạng, mức độ, kỹ năng, trạng thái. Chỉ câu đã duyệt vào được bộ; học sinh chỉ thấy bộ có nội dung `approved`.
- Chưa có: **thông báo đẩy** (cần Expo development build có `projectId` của EAS và điện thoại thật; ghi trong `TODO.md`).

## T1.13 Trình làm bài (23/12/2026, PR #14)

Nghiệm thu:

- Chấm tự động đúng trên bộ test từng dạng: `packages/shared/src/grading.test.ts` (26 ca cho 9 dạng tự chấm, gồm nhiều đáp án đúng, khoảng trắng thừa, hoa thường, dấu nháy cong, dấu chấm cuối câu, điểm từng phần cho điền từ và đọc hiểu). Viết và nói chờ giáo viên chấm (T2.5, T3.2).
- Chữ và nút cho lớp 1: đáp án cao ít nhất 64px (web) / 64dp (app), chữ 20 đến 24, mỗi màn một câu, thanh tiến độ.
- Lưu nháp: web lưu sau 1 giây và khi ẩn tab; app lưu sau 1 giây, khi app xuống nền và khi rời màn. Vào lại thì làm tiếp đúng chỗ (chạy thử: tải lại trang, quay ra rồi vào lại trên app).
- Chạy thật với `pnpm dev`: học sinh làm bộ đủ 11 dạng ở khung 360x640 trên web và app (bản web của Expo), nộp bài, thấy điểm 8.25 (9/11, 2 câu chờ chấm) cùng đáp án và giải thích. Không lỗi console, không tràn ngang.
- Học sinh không nhận đáp án trước khi nộp (`toStudentQuestion`, có test). Mỗi bài giao một lượt làm; làm lại để sau.

## T1.14 Kết quả và tiến độ (24/12/2026, PR #15)

Nghiệm thu:

- Số liệu khớp dữ liệu thô trong DB trên 3 tài khoản thử: `apps/api/src/results.test.ts` so điểm của từng học sinh (một em làm đúng hết, một em đúng một phần, một em chưa nộp) với các dòng `attempts` và `answers`. Chạy thật với `pnpm dev`: điểm trên trang bằng `score`/`max_score` đọc bằng `wrangler d1 execute` (An 10,5/11 = 9,5; Chi 2/11 = 1,75).
- Học sinh xem điểm và giải thích ngay sau khi nộp (T1.13); điểm hiện trong danh sách bài trên web và app.
- Giáo viên xem bảng điểm theo bài (`/teacher/sets/:id`: điểm từng em, tỉ lệ đúng từng câu) và theo học sinh (Tổng quan: số bài giao, đã nộp, điểm trung bình; `/teacher/students/:id`).
- Giáo viên mở bài làm (`/teacher/attempts/:id`), chấm câu viết và nói, sửa hoặc bỏ điểm tự chấm; tổng điểm và trạng thái bài (`submitted` hoặc `graded`) cập nhật theo. Câu viết hoặc nói để trống được 0 ngay, không chờ chấm.

## T1.11 Xuất Word và PDF (24/12/2026, PR #16)

Nghiệm thu:

- Phiếu bài tập ra .docx: nút "Tải Word" ở `/teacher/sets/:id`. File được tạo ngay trong trình duyệt nên không tốn CPU của Worker. Khổ A4, Times New Roman 13, lề trái 3 cm, các lề còn lại 2 cm. Câu hỏi chia nhóm "Exercise n" theo dạng. Đáp án và giải thích nằm ở trang riêng.
- Giáo án CV 5512 và giáo án gia sư ra .docx (`apps/web/src/lib/export/lesson-plan.ts`). Có đủ mục I, II, III, mỗi hoạt động có a), b), c), d). Phần d) là bảng 2 cột "Hoạt động của giáo viên và học sinh" / "Sản phẩm dự kiến", và dòng của bảng không bị cắt qua trang. Chưa có nút xuất vì chưa có giáo án trong DB; nút sẽ đặt ở trình soạn T1.10.
- PDF: trang in `/print/sets/:id` dùng khổ A4, giáo viên chọn "Lưu dưới dạng PDF" trong hộp thoại in.
- Kiểm tra: `apps/web/src/lib/export/export.test.ts` có 6 test (khổ giấy, font, thứ tự mục CV 5512, số bảng, đáp án không lộ trước trang đáp án). Đã mở các file .docx bằng LibreOffice và chuyển sang PDF: khổ A4, bảng không vỡ (phiếu 3 trang, giáo án mẫu 4 trang). Tải file từ trang web chạy `pnpm dev` cũng ra 3 trang A4. Chưa thử mở bằng Microsoft Word và Google Docs.
