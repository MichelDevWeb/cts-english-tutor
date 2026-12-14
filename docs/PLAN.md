# Kế hoạch triển khai CTS English Tutor

Dec 14, 2026 · @Micheo

> Bản gốc có sơ đồ kiến trúc và sơ đồ pipeline: https://claude.ai/artifact/UYH6hSxbPDb5fnYGUn3gEd

## Tổng quan

CTS English Tutor là một nền tảng gồm web cho giáo viên/admin và app Android/iOS (kèm bản web) cho học sinh lớp 1 đến 12, xây quanh một lõi bắt buộc: biến file PDF và tài liệu giấy thành giáo án, công thức ngữ pháp, tài liệu và bài tập, có giáo viên duyệt trước khi giao cho học sinh.

**Mục tiêu đo được cho bản MVP (khoảng 10 đến 12 tuần với Claude Code):**

- Từ 1 file PDF hoặc 10 ảnh chụp sách của một Unit, hệ thống tạo bản nháp giáo án theo khung CV 5512, bảng công thức ngữ pháp, danh sách từ vựng và bộ 30 đến 50 câu bài tập trong dưới 5 phút.
- Giáo viên sửa và duyệt bản nháp trong dưới 20 phút, thay vì 2 đến 3 giờ soạn tay.
- Học sinh làm bài trên điện thoại, được chấm tự động ngay, giáo viên xem được tiến độ từng em.

**Phạm vi:** chương trình GDPT 2018, bộ sách theo từng lớp và từng Unit (Global Success là mặc định; i-Learn Smart World, Friends Plus, English Discovery... thêm được qua dữ liệu, không cần sửa code). Ôn thi giữa kỳ, cuối kỳ và thi vào lớp 10 theo ma trận đề cấu hình được theo tỉnh.

**Ngoài phạm vi MVP:** lớp học video trực tuyến, thanh toán học phí, marketplace bán khoá học. Các mục này nằm ở giai đoạn sau nếu cần.

**Nguyên tắc thiết kế:**

1. AI chỉ tạo bản nháp. Không nội dung nào đến tay học sinh khi giáo viên chưa bấm Duyệt.
2. Mọi nội dung sinh ra đều truy được về nguồn (file, trang, đoạn) để giáo viên kiểm tra nhanh.
3. Dữ liệu chương trình (lớp, bộ sách, Unit, chủ điểm ngữ pháp) là dữ liệu có cấu trúc, là xương sống để gắn mọi tài nguyên và tiến độ.
4. Một codebase TypeScript dùng chung cho web, mobile và backend để một người kèm Claude Code duy trì được.

## Vai trò người dùng và hành trình chính

| Vai trò | Nền tảng chính | Việc chính |
| --- | --- | --- |
| Admin (chủ hệ thống) | Web | Quản lý tài khoản giáo viên, bộ sách, khung chương trình, ma trận đề, hạn mức chi phí AI |
| Giáo viên | Web (xem nhanh trên mobile) | Tải tài liệu, duyệt nội dung AI, soạn giáo án, giao bài, chấm bài tự luận, xem tiến độ |
| Học sinh | Mobile, web | Học bài, làm bài tập, ôn từ vựng, thi thử, xem kết quả |
| Phụ huynh (giai đoạn 3) | Mobile | Xem báo cáo tiến độ hằng tuần của con |

Với mô hình gia sư 1 kèm 1, mỗi giáo viên có ít học sinh nhưng mỗi em học một lớp và một bộ sách khác nhau. Vì vậy hệ thống giao bài theo từng học sinh, không chỉ theo lớp.

**Hành trình 1: biến tài liệu thành bài giảng (giáo viên, web)**

1. Chọn lớp, bộ sách, Unit. Tải lên PDF, hoặc chụp ảnh trang sách bằng điện thoại (chế độ quét tài liệu).
2. Hệ thống đọc tài liệu, hiển thị văn bản đã nhận dạng cạnh ảnh gốc để giáo viên sửa lỗi nhận dạng nếu có.
3. Giáo viên chọn đầu ra cần tạo: giáo án, công thức ngữ pháp, tài liệu tóm tắt, bài tập, đề kiểm tra.
4. Xem bản nháp, sửa trực tiếp, yêu cầu AI viết lại từng phần (ví dụ: "thêm 5 câu chia động từ khó hơn").
5. Duyệt, xuất file Word/PDF để in, và/hoặc giao cho học sinh kèm hạn nộp.

**Hành trình 2: học và ôn tập (học sinh, mobile)**

1. Mở app, thấy "Hôm nay": bài được giao, thẻ từ vựng đến hạn ôn, bài thi thử sắp tới.
2. Làm bài, nhận điểm và giải thích ngay với câu trắc nghiệm; câu tự luận chờ AI chấm sơ bộ rồi giáo viên xác nhận.
3. Câu sai tự động vào sổ lỗi sai và lịch ôn lặp lại.

**Hành trình 3: ôn thi (học sinh, mobile/web)**

1. Chọn kỳ thi: giữa kỳ I, cuối kỳ I, giữa kỳ II, cuối kỳ II, thi vào 10 (theo tỉnh).
2. Làm đề thi thử có đồng hồ, đúng cấu trúc ma trận đề.
3. Nhận báo cáo điểm yếu theo kỹ năng và chủ điểm, kèm bộ bài luyện bù.

## Danh sách tính năng theo độ ưu tiên

Giai đoạn 1 là MVP dùng được ngay cho việc dạy hằng ngày; mỗi giai đoạn sau chỉ bắt đầu khi giai đoạn trước đã được dùng thật với học sinh ít nhất 2 tuần.

| Tính năng | Người dùng | Giai đoạn | Ghi chú |
| --- | --- | --- | --- |
| Đăng nhập, vai trò admin/giáo viên/học sinh, giáo viên tạo tài khoản cho học sinh bằng mã mời | Tất cả | 1 | Học sinh nhỏ không cần email |
| Khung chương trình: lớp, bộ sách, Unit, bài (Getting started, A closer look 1/2, Communication, Skills 1/2, Looking back & Project) | Admin | 1 | Nạp sẵn khung Global Success lớp 1 đến 12 |
| Thư viện tài liệu: tải PDF/ảnh, gắn lớp/Unit, tìm kiếm | Giáo viên | 1 |  |
| Đọc PDF có sẵn chữ và PDF scan/ảnh chụp (OCR Việt + Anh, bảng, ô điền, tranh) | Giáo viên | 1 | Lõi bắt buộc |
| Chế độ quét tài liệu bằng camera (tự cắt góc, làm phẳng, nhiều trang) | Giáo viên | 1 | Trên app mobile |
| Màn hình soát OCR: ảnh gốc bên trái, văn bản bên phải, sửa trực tiếp | Giáo viên | 1 |  |
| Sinh giáo án theo khung CV 5512 | Giáo viên | 1 | Lõi bắt buộc |
| Sinh công thức ngữ pháp (cấu trúc, cách dùng, dấu hiệu, ví dụ, lỗi hay gặp) | Giáo viên | 1 | Lõi bắt buộc |
| Sinh tài liệu: từ vựng (IPA, loại từ, nghĩa, ví dụ), tóm tắt bài | Giáo viên | 1 | Lõi bắt buộc |
| Sinh bài tập nhiều dạng (trắc nghiệm, điền từ, chia động từ, sắp xếp câu, viết lại câu, đọc hiểu, tìm lỗi sai, phát âm/trọng âm) | Giáo viên | 1 | Lõi bắt buộc |
| Trình duyệt và sửa nội dung AI, viết lại từng phần, lịch sử phiên bản | Giáo viên | 1 |  |
| Xuất Word (.docx) và PDF để in, có đáp án tách riêng | Giáo viên | 1 |  |
| Ngân hàng câu hỏi gắn lớp/Unit/kỹ năng/chủ điểm/độ khó | Giáo viên | 1 |  |
| Giao bài cho từng học sinh, hạn nộp, nhắc qua thông báo đẩy | Giáo viên | 1 |  |
| Làm bài trên mobile/web, chấm tự động, giải thích đáp án | Học sinh | 1 |  |
| Bảng tiến độ cơ bản: điểm từng bài, tỉ lệ hoàn thành | Giáo viên | 1 |  |
| Theo dõi chi phí AI theo ngày và hạn mức | Admin | 1 | Tránh hóa đơn bất ngờ |
| Thẻ từ vựng với lặp lại ngắt quãng (FSRS), phát âm mẫu | Học sinh | 2 |  |
| Sổ lỗi sai và bài luyện bù tự sinh từ lỗi sai | Học sinh | 2 |  |
| Ma trận đề và sinh đề kiểm tra giữa kỳ/cuối kỳ (nhận biết, thông hiểu, vận dụng) | Giáo viên | 2 |  |
| Thi thử có đồng hồ, chống thoát app, trộn câu và đáp án | Học sinh | 2 |  |
| AI chấm viết (câu, đoạn văn, email) theo tiêu chí, giáo viên xác nhận | Giáo viên, học sinh | 2 |  |
| Bài nghe: sinh audio từ kịch bản bằng text-to-speech, hoặc tải audio gốc | Giáo viên | 2 |  |
| Thống kê điểm yếu theo kỹ năng/chủ điểm, biểu đồ tiến bộ | Giáo viên, học sinh | 2 |  |
| Chế độ offline cho học sinh (tải bài, nộp khi có mạng) | Học sinh | 2 |  |
| Luyện thi vào 10 theo tỉnh: đề cũ, ma trận, lộ trình ôn theo tuần | Học sinh | 3 |  |
| Lộ trình học cá nhân hóa: AI đề xuất bài tiếp theo dựa trên điểm yếu | Học sinh | 3 |  |
| Luyện nói và chấm phát âm (độ chính xác, trôi chảy, từng âm vị) | Học sinh | 3 |  |
| Gia sư AI hỏi đáp trong phạm vi bài đã học, có giới hạn và nhật ký | Học sinh | 3 |  |
| Báo cáo tuần cho phụ huynh (app hoặc Zalo/email) | Phụ huynh | 3 |  |
| Game hóa: chuỗi ngày học, huy hiệu, bảng xếp hạng riêng tư | Học sinh | 3 | Phù hợp lớp 1 đến 9 |
| Lịch dạy, điểm danh, nhật ký buổi học, học phí | Giáo viên | 4 | Quản lý vận hành lớp kèm |
| Nhiều giáo viên, chia sẻ ngân hàng đề, phân quyền trung tâm | Admin | 4 | Nếu mở rộng thành trung tâm |

**Giáo án CV 5512 mà hệ thống phải sinh ra** gồm: thông tin chung (trường, tổ, giáo viên, bài, số tiết); I. Mục tiêu (kiến thức, năng lực, phẩm chất); II. Thiết bị dạy học và học liệu; III. Tiến trình dạy học với 4 hoạt động (Mở đầu/Khởi động, Hình thành kiến thức mới, Luyện tập, Vận dụng), mỗi hoạt động có a) Mục tiêu, b) Nội dung, c) Sản phẩm, d) Tổ chức thực hiện (giao nhiệm vụ, thực hiện, báo cáo thảo luận, kết luận). Vì dạy 1 kèm 1, nên có thêm mẫu "giáo án gia sư" gọn hơn (mục tiêu buổi, ôn bài cũ, nội dung mới, luyện tập, bài về nhà, ghi chú riêng cho học sinh). Mẫu giáo án lưu dạng dữ liệu nên giáo viên tự thêm mẫu mới được.

## Kiến trúc và tech stack

Đề xuất: monorepo TypeScript gồm Next.js (web), Expo (mobile), API Hono và worker AI chạy hàng đợi, dữ liệu trên PostgreSQL và file trên Cloudflare R2. Một ngôn ngữ cho toàn bộ giúp Claude Code dùng chung kiểu dữ liệu, schema kiểm tra và API client giữa web và mobile.

*Diagram: Mọi việc AI nặng chạy ở worker riêng, web và mobile chỉ gọi một API (kiến trúc hệ thống · 2 ứng dụng, 1 API, 1 worker AI)*

Web và mobile chỉ gọi API; mọi tác vụ AI dài (đọc PDF, sinh giáo án) đi qua hàng đợi để không bị timeout và có thể thử lại. Giao diện theo dõi trạng thái job qua polling hoặc Server-Sent Events.

| Lớp | Lựa chọn | Lý do |
| --- | --- | --- |
| Monorepo | pnpm workspaces + Turborepo | `apps/web`, `apps/mobile`, `apps/api`, `apps/worker`, `packages/db`, `packages/shared`, `packages/ai`, `packages/exporters` |
| Web | Next.js (App Router), Tailwind CSS, shadcn/ui, TipTap cho trình soạn giáo án | Hệ sinh thái lớn, Claude Code viết tốt, TipTap cho sửa văn bản phong phú |
| Mobile | Expo (React Native) + Expo Router, EAS Build | Chung TypeScript với web; build iOS/Android trên cloud, không cần máy Mac để build |
| Quét tài liệu trên mobile | `react-native-document-scanner-plugin` (VisionKit trên iOS, ML Kit Document Scanner trên Android) | Tự bắt góc, làm phẳng, nhiều trang, chạy trên máy |
| API | Hono + `@hono/zod-openapi` trên Cloudflare Workers | Nhẹ, sinh tài liệu OpenAPI, từ đó sinh client dùng chung |
| Xác thực | Better Auth (email, Google; học sinh dùng tên đăng nhập + mật khẩu do giáo viên cấp) | Tự host, không khóa nhà cung cấp |
| Cơ sở dữ liệu | Cloudflare D1 (SQLite) + Drizzle ORM; vector trong Cloudflare Vectorize (768 chiều, embedding bằng Workers AI) | Thuần Cloudflare, có gói miễn phí; D1 chạy local ngay trong `wrangler dev` |
| Hàng đợi | Cloudflare Queues + Workflows | Retry, các bước bền vững, theo dõi tiến độ job; `wrangler dev` giả lập khi chạy local |
| Lưu file | Cloudflare R2 (API giống S3), URL ký có hạn | Không tính phí băng thông tải xuống |
| Xử lý PDF/ảnh | Claude đọc PDF trực tiếp; `unpdf` (lớp chữ, tách trang) trong Worker; Cloudflare Images (xoay, nén ảnh chụp); Cloudflare Containers cho việc nặng nếu cần | Workers không chạy được thư viện native như `sharp` |
| AI | Anthropic TypeScript SDK (`@anthropic-ai/sdk`), mặc định `claude-opus-5-5`, structured outputs | Đọc PDF và ảnh trực tiếp, tiếng Việt tốt, trả JSON đúng schema |
| Xuất file | `docx` (Word), Playwright in HTML ra PDF | Giáo viên in hoặc chỉnh tiếp trong Word |
| Giọng nói (giai đoạn 2, 3) | Azure AI Speech: text-to-speech và Pronunciation Assessment | Chấm phát âm theo từng âm vị, có giọng Anh-Mỹ và Anh-Anh |
| Lặp lại ngắt quãng | `ts-fsrs` | Thuật toán FSRS hiện đại, có sẵn cho TypeScript |
| Hạ tầng | Toàn bộ trên Cloudflare: web (OpenNext trên Workers), API, worker AI, D1, Vectorize, R2, Queues, Workflows. Local: `wrangler dev`, không cần Docker | Một nhà cung cấp; bắt đầu ở gói miễn phí |
| Giám sát | Sentry (lỗi), PostHog (hành vi), bảng `ai_usage` tự ghi (chi phí AI) |  |
| Kiểm thử | Vitest, Playwright (web), Maestro (mobile) |  |

**Vì sao Expo thay vì Flutter:** Flutter mạnh về giao diện nhưng dùng Dart, buộc viết lại schema, kiểu dữ liệu và API client lần thứ hai. Với một người phát triển cùng Claude Code, dùng chung TypeScript giảm khoảng một phần ba khối lượng code và lỗi lệch dữ liệu giữa web và mobile.

## Mô hình dữ liệu

Dữ liệu xoay quanh 4 cụm: chương trình học, tài liệu nguồn, nội dung sinh ra, và hoạt động học của học sinh. Mọi bảng có `id` (UUID), `created_at`, `updated_at`; bảng thuộc về giáo viên có `owner_id` để tách dữ liệu giữa các giáo viên.

**Cụm 1: chương trình học**

| Bảng | Trường chính | Ghi chú |
| --- | --- | --- |
| `grades` | `level` (1 đến 12), `stage` (tiểu học, THCS, THPT) |  |
| `textbook_series` | `name` (Global Success...), `publisher` |  |
| `textbooks` | `series_id`, `grade_id`, `volume` (tập 1, 2) |  |
| `units` | `textbook_id`, `number`, `title`, `topic` | Ví dụ: Unit 3, "Community service" |
| `lessons` | `unit_id`, `type` (getting\_started, closer\_look\_1...), `order` | Theo cấu trúc từng bộ sách |
| `grammar_points` | `code`, `name`, `level_min`, `level_max` | Danh mục chuẩn: present\_simple, passive\_voice... dùng để gắn thẻ |
| `exam_blueprints` | `kind` (giua\_ky\_1, cuoi\_ky\_1, giua\_ky\_2, cuoi\_ky\_2, vao\_10), `province`, `grade_id`, `sections` (JSON: phần, số câu, dạng, mức độ, điểm) | Ma trận đề cấu hình được |

**Cụm 2: tài liệu nguồn và xử lý**

| Bảng | Trường chính | Ghi chú |
| --- | --- | --- |
| `source_documents` | `owner_id`, `title`, `kind` (pdf, images), `unit_id?`, `status` (uploaded, extracting, review, ready, failed), `page_count`, `storage_key` | Một lần tải lên |
| `document_pages` | `document_id`, `page_no`, `image_key`, `has_text_layer`, `ocr_markdown`, `ocr_confidence`, `edited_markdown`, `layout` (JSON khối: heading, đoạn, bảng, bài tập, hình) | Lưu cả bản AI đọc và bản giáo viên sửa |
| `document_chunks` | `document_id`, `page_from`, `page_to`, `content`, `vector_id` (khóa của vector trong Vectorize) | Dùng để trích nguồn và tìm kiếm |
| `ai_jobs` | `type` (extract, lesson\_plan, grammar, material, exercises, test, grade\_writing), `input_ref`, `status`, `progress`, `error`, `attempts` | Gắn với instance Cloudflare Workflow |
| `ai_usage` | `job_id`, `model`, `input_tokens`, `output_tokens`, `cache_read_tokens`, `cost_usd` | Theo dõi chi phí |

**Cụm 3: nội dung sinh ra**

| Bảng | Trường chính | Ghi chú |
| --- | --- | --- |
| `content_items` | `owner_id`, `type` (lesson\_plan, grammar\_sheet, vocab\_list, reading\_material, exercise\_set, test), `unit_id?`, `status` (draft, approved, archived), `current_version_id`, `source_document_ids` | Một sản phẩm giáo viên thấy trong thư viện |
| `content_versions` | `item_id`, `version_no`, `body` (JSON theo schema của từng loại), `created_by` (ai, teacher), `prompt_ref` | Lịch sử phiên bản, quay lại được |
| `lesson_plan_templates` | `name` (CV 5512, gia sư 1-1), `schema` (JSON) | Mẫu giáo án dạng dữ liệu |
| `questions` | `owner_id`, `type` (mcq, fill\_blank, verb\_form, reorder, rewrite, reading, error\_id, pronunciation, stress, writing, speaking), `stem`, `options`, `answer`, `explanation_vi`, `skill`, `grammar_point_ids`, `unit_id`, `difficulty` (nhan\_biet, thong\_hieu, van\_dung, van\_dung\_cao), `source_ref` (trang/đoạn nguồn), `status` | Ngân hàng câu hỏi |
| `vocab_items` | `unit_id`, `word`, `ipa`, `pos`, `meaning_vi`, `example`, `audio_key` |  |
| `question_sets` | `content_item_id`, `title`, `time_limit_min?`, `shuffle`, `blueprint_id?` | Bài tập hoặc đề thi |
| `question_set_items` | `set_id`, `question_id`, `order`, `points` |  |

**Cụm 4: người dùng và hoạt động học**

| Bảng | Trường chính | Ghi chú |
| --- | --- | --- |
| `users` | `role` (admin, teacher, student, parent), `name`, `username`, `email?` |  |
| `student_profiles` | `user_id`, `teacher_id`, `grade_id`, `textbook_series_id`, `school`, `province`, `goals` | Mỗi học sinh có lớp và bộ sách riêng |
| `assignments` | `set_id`, `student_id`, `due_at`, `mode` (practice, test), `status` |  |
| `attempts` | `assignment_id?`, `student_id`, `set_id`, `started_at`, `submitted_at`, `score`, `max_score` |  |
| `answers` | `attempt_id`, `question_id`, `response` (JSON), `is_correct?`, `points`, `ai_feedback?`, `teacher_override?` | Câu tự luận chờ giáo viên xác nhận |
| `mastery` | `student_id`, `grammar_point_id` hoặc `skill`, `score` (0 đến 1), `last_seen_at` | Tính lại sau mỗi bài |
| `srs_cards` | `student_id`, `vocab_item_id` hoặc `question_id`, trạng thái FSRS (`due`, `stability`, `difficulty`, `reps`, `lapses`) | Lặp lại ngắt quãng và sổ lỗi sai |
| `consents` | `student_id`, `parent_name`, `parent_contact`, `granted_at`, `scope` | Đồng ý của phụ huynh về dữ liệu |

Nội dung trong `content_versions.body` và `questions` được kiểm tra bằng schema Zod đặt trong `packages/shared`. Cùng schema đó được đưa cho Claude dưới dạng JSON Schema của structured outputs, nên dữ liệu AI trả về luôn đúng cấu trúc trước khi vào cơ sở dữ liệu.

## Pipeline AI: từ PDF và tài liệu giấy đến giáo án, bài tập

Pipeline chạy 8 bước trong worker, tách "đọc tài liệu" khỏi "sinh nội dung": tài liệu chỉ đọc một lần, giáo viên soát một lần, rồi sinh bao nhiêu loại nội dung cũng được mà không phải đọc lại.

*Diagram: Không nội dung nào đến học sinh trước khi giáo viên duyệt (pipeline AI · 8 bước từ tài liệu đến bài giao)*

Mỗi bước là một bước (step) của Cloudflare Workflow, ghi trạng thái vào `ai_jobs`; lỗi ở bước nào thì chỉ chạy lại bước đó.

**Bước 1, thu nhận.** Web nhận PDF (tối đa 100 MB) hoặc nhiều ảnh JPG/PNG/HEIC. App mobile có nút "Quét tài liệu" dùng trình quét của hệ điều hành, tự cắt góc và làm phẳng trên máy, ghép nhiều trang thành một tài liệu. File tải thẳng lên R2 bằng URL ký sẵn, không đi qua API.

**Bước 2, tiền xử lý.** `unpdf` tách từng trang (ảnh chụp đi qua Cloudflare Images để xoay và nén), kiểm tra trang có lớp chữ thật hay không (PDF xuất từ Word có, PDF scan thì không), và render mỗi trang thành ảnh khoảng 1.500 px cạnh dài. `sharp` tự xoay theo EXIF, tăng tương phản, nén JPEG. Ảnh trang lưu lại để hiển thị cạnh văn bản khi soát.

**Bước 3, trích xuất.** Gửi Claude từng nhóm 4 đến 8 trang (ảnh trang, kèm lớp chữ nếu có để làm gợi ý). Yêu cầu trả về qua structured outputs một JSON cho mỗi trang: `markdown` (giữ dấu tiếng Việt, bảng thành bảng Markdown, chỗ trống điền từ giữ nguyên `____`, tranh thay bằng `[Hình: mô tả ngắn]`), `blocks` (loại khối: tiêu đề, đoạn đọc, bài tập kèm số bài, bảng từ vựng, hộp ngữ pháp, chữ viết tay), và `confidence` từ 0 đến 1 kèm danh sách đoạn không chắc chắn. Claude đọc được PDF trực tiếp, nhưng gửi theo nhóm trang giúp tiến độ hiển thị từng phần và lỗi một trang không làm hỏng cả tài liệu.

**Bước 4, soát OCR.** Màn hình chia đôi: ảnh trang bên trái, văn bản bên phải, đoạn có độ tin cậy thấp được tô vàng. Giáo viên sửa và lưu vào `edited_markdown`. Trang có độ tin cậy trên 0,9 được đánh dấu "có thể bỏ qua" để tiết kiệm thời gian.

**Bước 5, phân tích.** Một lượt Claude đọc toàn bộ văn bản đã soát và trả về "bản đồ nội dung": Unit và chủ đề, danh sách từ vựng, điểm ngữ pháp (ánh xạ về danh mục `grammar_points`), âm cần luyện, các bài tập gốc và đáp án nếu có. Văn bản được chia đoạn khoảng 800 token, tạo embedding, lưu vào `document_chunks` để trích nguồn.

**Bước 6, sinh nội dung.** Mỗi loại đầu ra là một job riêng, chạy song song, dùng chung một tiền tố prompt được cache (hướng dẫn hệ thống, bối cảnh lớp/Unit, văn bản tài liệu, bản đồ nội dung), chỉ khác phần yêu cầu cuối. Bối cảnh luôn nêu trình độ mục tiêu theo GDPT 2018 (hết tiểu học bậc 1, hết THCS bậc 2, hết THPT bậc 3 theo khung 6 bậc, tương đương A1, A2, B1). Đầu ra:

- Giáo án theo mẫu chọn (CV 5512 hoặc gia sư 1-1), số tiết và thời lượng từng hoạt động do giáo viên nhập.
- Bảng ngữ pháp: công thức khẳng định/phủ định/nghi vấn, cách dùng, dấu hiệu nhận biết, ví dụ lấy từ chính bài học, lỗi hay gặp của học sinh Việt Nam, giải thích bằng tiếng Việt.
- Tài liệu: danh sách từ vựng (IPA, loại từ, nghĩa, ví dụ, từ liên quan), tóm tắt bài, bài đọc mở rộng cùng chủ đề.
- Bài tập: giáo viên chọn số câu theo dạng và theo mức độ (nhận biết, thông hiểu, vận dụng, vận dụng cao). Mỗi câu có đáp án, giải thích tiếng Việt, thẻ ngữ pháp, và trích nguồn trang.
- Đề kiểm tra: sinh theo `exam_blueprints`, ưu tiên lấy câu đã duyệt trong ngân hàng trước, chỉ sinh mới phần còn thiếu.

**Bước 7, kiểm định tự động.** (a) Kiểm tra schema bằng Zod. (b) Luật cứng: câu trắc nghiệm có đúng một đáp án, phương án không trùng, số chỗ trống khớp số đáp án, không trùng câu đã có. (c) Một lượt Claude riêng làm bài mà không nhìn đáp án; câu nào kết quả khác đáp án thì gắn cờ "cần xem". (d) Gắn cờ câu dùng từ vựng hoặc ngữ pháp vượt trình độ lớp.

**Bước 8, duyệt.** Trình soạn hiển thị cờ kiểm định và nguồn trích cạnh từng phần. Giáo viên sửa tay, hoặc chọn một phần và gõ yêu cầu cho AI viết lại đúng phần đó (tạo phiên bản mới, không ghi đè). Chỉ khi bấm Duyệt, câu hỏi mới vào ngân hàng và nội dung mới giao được cho học sinh.

**Cấu hình Claude API.**

- Model mặc định: `claude-opus-5-5` cho mọi bước, đặt `output_config.effort` rõ ràng (mặc định của model này là `medium`; dùng `high` cho giáo án và đề thi). Thinking của Opus 5.5 luôn bật và không tắt được, điều chỉnh bằng effort.
- Khi đã có bộ đánh giá (xem giai đoạn 1), thử `claude-sonnet-5-5` hoặc `claude-haiku-5-5` cho bước trích xuất và chấm bài; chỉ đổi nếu chất lượng giữ nguyên trên bộ đánh giá. Đây là quyết định của bạn, không tự động hạ model.
- Structured outputs (`output_config.format` với JSON Schema sinh từ Zod) cho mọi đầu ra. Không dùng prefill (bị từ chối trên model mới) và không ép `tool_choice` kiểu `any`/`tool` (Opus 5.5 trả lỗi 400).
- Streaming cho yêu cầu dài, `max_tokens` khoảng 32.000 cho giáo án.
- Prompt caching cho tiền tố chung ở bước 6; Files API để tải tài liệu lên một lần và dùng lại qua nhiều lần gọi.
- Message Batches (giảm 50% chi phí) cho việc xử lý hàng loạt không cần gấp, ví dụ nạp cả bộ sách vào đầu năm học.
- Luôn kiểm tra `stop_reason` (kể cả `refusal`) trước khi đọc nội dung; bật server-side fallback (beta `server-side-fallback-2026-07-01`, `fallbacks: "default"`).
- Mọi prompt nằm trong `packages/ai/prompts`, có phiên bản, được ghi vào `content_versions.prompt_ref` để biết nội dung nào sinh từ prompt nào.

**Phương án dự phòng cho OCR.** Nếu bộ đánh giá cho thấy Claude đọc chưa đủ tốt với một loại tài liệu (ví dụ chữ viết tay, bản photo mờ), thêm một bước OCR chuyên dụng (Google Cloud Document AI hoặc Azure AI Document Intelligence) chạy trước, rồi đưa kết quả cho Claude dựng cấu trúc. Thiết kế giao diện `OcrProvider` ngay từ đầu để thay được.

## Chi phí và vận hành

Ước tính: xử lý trọn một Unit 10 trang (đọc tài liệu, giáo án, ngữ pháp, từ vựng, 40 câu bài tập kèm kiểm định) tốn khoảng 1,2 USD (khoảng 30.000 đồng) trên `claude-opus-5-5`, giá 4 USD/1 triệu token đầu vào và 20 USD/1 triệu token đầu ra. Đây là con số gần đúng từ ước lượng token, cần đo lại bằng bảng `ai_usage` sau 2 tuần dùng thật.

| Tác vụ (một Unit 10 trang) | Token vào (ước) | Token ra kể cả thinking (ước) | Chi phí (USD, ước) |
| --- | --- | --- | --- |
| Đọc 10 trang ảnh | 23.000 | 10.000 | 0,29 |
| Phân tích nội dung | 10.000 | 3.000 | 0,10 |
| Giáo án CV 5512 | 12.000 | 12.000 | 0,29 |
| Ngữ pháp và từ vựng | 12.000 | 6.000 | 0,17 |
| 40 câu bài tập | 12.000 | 10.000 | 0,25 |
| Kiểm định (giải lại đề) | 10.000 | 4.000 | 0,12 |
| **Tổng** |  |  | **khoảng 1,2** |

Phần văn bản tài liệu lặp lại ở các bước sinh nội dung được cache nên thực tế thấp hơn; xử lý bằng Message Batches giảm thêm 50%. Nếu bạn dạy khoảng 70 Unit mỗi năm, chi phí sinh nội dung vào khoảng 40 đến 85 USD mỗi năm.

**Chi phí phía học sinh:** bài trắc nghiệm và điền từ chấm bằng code, không tốn tiền AI. AI nhận xét một đoạn văn khoảng 0,03 USD. Chấm phát âm và đọc văn bản thành giọng nói tính theo thời lượng audio và số ký tự của Azure; cần xem bảng giá Azure tại thời điểm làm giai đoạn 3. Audio bài nghe sinh một lần rồi lưu lại, không sinh lại mỗi lần nghe.

**Hạ tầng (gần đúng, cần kiểm lại khi đăng ký):** gói miễn phí của Cloudflare đủ cho giai đoạn đầu (Workers 100.000 request/ngày, D1 5 GB và 100.000 lượt ghi/ngày, Queues 10.000 thao tác/ngày, Workflows, R2 10 GB, Vectorize 5 triệu chiều lưu trữ); khi chạm giới hạn, gói Workers Paid khoảng 5 USD/tháng. Tài khoản Apple Developer 99 USD/năm và Google Play 25 USD một lần để đưa app lên cửa hàng.

**Kiểm soát chi phí ngay từ MVP:**

- Hạn mức USD theo ngày cho mỗi giáo viên và cho toàn hệ thống; vượt hạn mức thì job chờ đến hôm sau và báo cho admin.
- Băm nội dung file (SHA-256): cùng một file tải lại thì dùng lại kết quả đọc, không OCR lại.
- Ghi `ai_usage` cho mọi lần gọi, bảng chi phí theo ngày, loại tác vụ và model trong trang admin.
- Gia sư AI cho học sinh (giai đoạn 3) có giới hạn số lượt hỏi mỗi ngày.

## Lộ trình theo giai đoạn

Bốn giai đoạn, MVP (giai đoạn 0 và 1) khoảng 12 tuần. Mỗi task dưới đây đủ nhỏ để giao cho Claude Code trong một phiên, kèm tiêu chí nghiệm thu kiểm tra được. Không chuyển sang giai đoạn sau khi tiêu chí cổng của giai đoạn trước chưa đạt.

### Giai đoạn 0: Nền móng (tuần 1 đến 2)

1. **T0.1 Khởi tạo monorepo.** pnpm + Turborepo, TypeScript strict, ESLint, Prettier, Vitest; khung `apps/web`, `apps/mobile`, `apps/api`, `apps/worker`, `packages/shared`, `packages/db`, `packages/ai`; GitHub Actions chạy lint, typecheck, test.
   - Nghiệm thu: `pnpm dev` chạy đồng thời web, api, worker; `pnpm test` xanh; CI xanh trên pull request đầu tiên.
2. **T0.2 Cơ sở dữ liệu.** Drizzle schema (SQLite cho D1) cho toàn bộ bảng ở phần Mô hình dữ liệu, migration áp dụng bằng `wrangler d1 migrations apply`.
   - Nghiệm thu: `pnpm db:migrate` tạo đủ bảng trên DB trống; có test kiểm tra ràng buộc khóa ngoại chính.
3. **T0.3 Dữ liệu chương trình mẫu.** Seed lớp 1 đến 12, bộ Global Success, danh sách Unit từng lớp, cấu trúc bài học, danh mục khoảng 60 điểm ngữ pháp. Nguồn là file JSON trong `packages/db/seed`, bạn kiểm tra lại tên Unit theo sách thật.
   - Nghiệm thu: trang admin liệt kê đủ 12 lớp và Unit; thêm bộ sách mới chỉ bằng file JSON, không sửa code.
4. **T0.4 Xác thực và phân quyền.** Better Auth, 3 vai trò; giáo viên tạo tài khoản học sinh (tên đăng nhập + mật khẩu) hoặc mã mời; middleware kiểm tra quyền ở mọi route API.
   - Nghiệm thu: test tự động chứng minh học sinh không đọc được bản nháp, giáo viên A không đọc được dữ liệu của giáo viên B.
5. **T0.5 Khung ứng dụng.** Web: layout giáo viên/admin/học sinh, đăng nhập. Mobile: Expo Router, đăng nhập, tab Hôm nay/Bài tập/Ôn tập/Tôi. API client sinh từ OpenAPI dùng chung.
   - Nghiệm thu: đăng nhập cùng một tài khoản trên web và Expo Go (Android thật, iOS thật hoặc giả lập).
6. **T0.6 Worker và hàng đợi.** Cloudflare Queues + Workflows (thay BullMQ/Redis), bảng `ai_jobs`, API xem trạng thái job, retry 3 lần có giãn cách, wrapper gọi Claude ghi `ai_usage`, hạn mức chi phí theo ngày.
   - Nghiệm thu: job mẫu gọi Claude, ghi đúng token và chi phí; khi vượt hạn mức giả lập, job chuyển sang trạng thái chờ thay vì gọi API.

### Giai đoạn 1: MVP (tuần 3 đến 12)

**1A. Đọc tài liệu (tuần 3 đến 5)**

1. **T1.1 Bộ tài liệu kiểm thử.** Bạn chuẩn bị 20 đến 30 trang mẫu: PDF có chữ, PDF scan, ảnh chụp điện thoại (nghiêng, thiếu sáng), trang có bảng, trang có chữ viết tay, đề kiểm tra cũ. Mỗi trang kèm bản chép đúng (ground truth). Lưu trong `eval/ocr/`, không đưa lên kho công khai.
   - Nghiệm thu: có script `pnpm eval:ocr` tính tỉ lệ lỗi ký tự (CER) và tỉ lệ giữ đúng bảng trên bộ này.
2. **T1.2 Tải lên và thư viện.** URL ký sẵn lên R2, gắn lớp/Unit, danh sách tài liệu có trạng thái, tìm theo tên.
   - Nghiệm thu: tải PDF 50 trang/40 MB thành công; file trùng băm được nhận ra.
3. **T1.3 Tiền xử lý và trích xuất.** Bước 2 và 3 của pipeline, giao diện `OcrProvider`, tiến độ theo từng trang.
   - Nghiệm thu: trên bộ kiểm thử, CER dưới 2% với PDF có chữ và ảnh rõ, dưới 5% với ảnh chụp khó; dấu tiếng Việt đúng; bảng giữ đúng số hàng/cột ở ít nhất 90% bảng; 10 trang xong dưới 2 phút.
4. **T1.4 Quét tài liệu trên mobile.** Nút quét trong app giáo viên, nhiều trang, tải lên thành một tài liệu. Cần development build của Expo (không chạy trong Expo Go).
   - Nghiệm thu: quét 5 trang sách trên Android và iPhone thật, ảnh đã cắt góc xuất hiện trong thư viện web.
5. **T1.5 Màn hình soát OCR.** Chia đôi ảnh/văn bản, tô vàng chỗ không chắc, sửa và lưu, nút "Xong soát".
   - Nghiệm thu: sửa một trang rồi sinh nội dung, nội dung dùng bản đã sửa.

**1B. Sinh nội dung và duyệt (tuần 6 đến 9)**

1. **T1.6 Phân tích và chia đoạn.** Bước 5, embedding, lưu "bản đồ nội dung".
   - Nghiệm thu: với 5 Unit mẫu, bạn xác nhận danh sách từ vựng và ngữ pháp đúng ít nhất 90%.
2. **T1.7 Schema nội dung.** Zod cho giáo án CV 5512, giáo án gia sư, bảng ngữ pháp, danh sách từ vựng, 11 loại câu hỏi; chuyển sang JSON Schema cho structured outputs.
   - Nghiệm thu: test round-trip cho mỗi schema; một giáo án CV 5512 mẫu do bạn viết tay qua được schema.
3. **T1.8 Sinh giáo án, ngữ pháp, tài liệu.** Prompt có phiên bản, prompt caching, streaming, trích nguồn trang.
   - Nghiệm thu: trên 5 Unit mẫu, bạn chấm theo thang 1 đến 5 (đúng nội dung, đúng khung, dùng được ngay) đạt trung bình từ 4; giáo án đủ 4 hoạt động, mỗi hoạt động đủ a, b, c, d.
4. **T1.9 Sinh bài tập và kiểm định.** Bước 6 và 7: chọn dạng, số câu, mức độ; luật cứng; lượt giải lại đề.
   - Nghiệm thu: trên 200 câu sinh ra, tỉ lệ câu sai đáp án lọt qua kiểm định mà không bị gắn cờ dưới 2%.
5. **T1.10 Trình soạn và duyệt.** TipTap cho giáo án, bảng sửa cho câu hỏi, AI viết lại phần được chọn, lịch sử phiên bản, nút Duyệt.
   - Nghiệm thu: viết lại một hoạt động không làm thay đổi phần khác; quay lại phiên bản cũ được; nội dung chưa duyệt không giao được.
6. **T1.11 Xuất Word và PDF.** Giáo án và phiếu bài tập ra .docx đúng định dạng (Times New Roman 13 hoặc 14, lề chuẩn, bảng hoạt động), đáp án trang riêng.
   - Nghiệm thu: file mở đúng trong Word và Google Docs, in A4 không vỡ bảng.

**1C. Học sinh làm bài (tuần 10 đến 12)**

1. **T1.12 Ngân hàng câu hỏi và giao bài.** Lọc theo lớp/Unit/dạng/mức độ, tạo bộ bài tập, giao cho từng học sinh với hạn nộp.
   - Nghiệm thu: giao một bộ cho 3 học sinh, mỗi em thấy bài trong tab Hôm nay và nhận thông báo đẩy.
2. **T1.13 Trình làm bài.** Component cho 11 dạng câu, dùng chung logic chấm trong `packages/shared`, giao diện riêng cho web và mobile, lưu nháp khi thoát app.
   - Nghiệm thu: chấm tự động đúng 100% trên bộ test mỗi dạng (kể cả chấp nhận nhiều đáp án đúng và bỏ qua khoảng trắng, hoa thường); chữ và nút đủ lớn cho học sinh lớp 1.
3. **T1.14 Kết quả và tiến độ cơ bản.** Học sinh xem điểm và giải thích; giáo viên xem bảng điểm theo học sinh và theo bài.
   - Nghiệm thu: số liệu khớp với dữ liệu thô trong DB trên 3 tài khoản thử.
4. **T1.15 Phát hành thử.** EAS Build, TestFlight (iOS) và Internal testing (Android); web (OpenNext), API và worker lên Cloudflare Workers; tạo D1, Vectorize, R2, Queues, Workflows; Sentry.
   - Nghiệm thu: 3 học sinh thật cài app qua link thử và làm bài thành công.

**Cổng kết thúc MVP:** bạn dùng hệ thống soạn ít nhất 10 Unit thật, thời gian soạn mỗi Unit giảm còn dưới 30 phút, và học sinh nộp ít nhất 30 bài trong 2 tuần.

### Giai đoạn 2: Ôn luyện và kiểm tra (tuần 13 đến 20)

1. **T2.1 Thẻ từ vựng FSRS.** Thẻ tạo từ `vocab_items` đã duyệt, 4 nút đánh giá, audio phát âm mẫu (TTS, sinh một lần), nhắc ôn hằng ngày.
   - Nghiệm thu: lịch ôn khớp kết quả của `ts-fsrs` trong test; hoạt động offline rồi đồng bộ khi có mạng.
2. **T2.2 Sổ lỗi sai và luyện bù.** Câu sai vào `srs_cards`; nút "Luyện thêm" lấy câu cùng điểm ngữ pháp trong ngân hàng trước, thiếu mới sinh thêm (phải qua duyệt hoặc giáo viên bật tự duyệt cho loại này).
   - Nghiệm thu: sau khi sai 3 câu thì hiện thẻ ôn của đúng 3 câu đó theo lịch.
3. **T2.3 Ma trận đề và sinh đề.** Trình tạo `exam_blueprints` (phần, dạng, số câu, mức độ, điểm); mẫu sẵn cho giữa kỳ, cuối kỳ từng cấp; sinh đề và nhiều mã đề trộn.
   - Nghiệm thu: đề sinh ra đúng 100% số câu theo từng ô của ma trận; 4 mã đề khác thứ tự nhưng cùng nội dung.
4. **T2.4 Thi thử.** Đồng hồ đếm ngược, tự nộp khi hết giờ, ghi số lần rời app, xem lại bài sau khi nộp.
   - Nghiệm thu: mất mạng giữa chừng vẫn giữ được câu trả lời và nộp khi có mạng lại.
5. **T2.5 AI chấm viết.** Rubric theo cấp (nội dung, ngữ pháp, từ vựng, mạch lạc), nhận xét tiếng Việt, gạch lỗi trong bài, giáo viên xác nhận hoặc sửa điểm trước khi học sinh thấy.
   - Nghiệm thu: trên 30 bài mẫu bạn đã chấm, điểm AI lệch không quá 1 điểm (thang 10) ở ít nhất 85% bài.
6. **T2.6 Bài nghe.** Sinh kịch bản hội thoại theo Unit, TTS nhiều giọng, hoặc tải audio gốc; câu hỏi nghe gắn mốc thời gian.
   - Nghiệm thu: audio phát trên cả web và mobile, tua và nghe lại được, chỉ sinh audio một lần.
7. **T2.7 Báo cáo điểm yếu.** Tính `mastery` theo điểm ngữ pháp và kỹ năng; biểu đồ tiến bộ theo tuần; gợi ý 3 chủ điểm cần ôn.
   - Nghiệm thu: học sinh thử cố ý sai toàn bộ câu bị động thì "câu bị động" xuất hiện đầu danh sách yếu.

### Giai đoạn 3: Nâng cao (tuần 21 trở đi)

1. **T3.1 Luyện thi vào 10.** Ma trận theo tỉnh bạn dạy (cấu trúc đề khác nhau giữa các tỉnh và có thể đổi theo năm, nên là dữ liệu do admin cập nhật), nhập đề cũ qua chính pipeline PDF, lộ trình ôn theo tuần đến ngày thi.
   - Nghiệm thu: nhập một đề thi vào 10 cũ từ PDF thành bài thi thử làm được trong dưới 15 phút thao tác của giáo viên.
2. **T3.2 Luyện nói và chấm phát âm.** Ghi âm trên mobile, Azure Pronunciation Assessment trả điểm độ chính xác, trôi chảy, đầy đủ và điểm từng âm vị; tô màu từ phát âm sai; Claude viết lời khuyên tiếng Việt (ví dụ âm cuối /s/, /t/, âm /θ/).
   - Nghiệm thu: độ trễ từ lúc dừng ghi đến khi có điểm dưới 5 giây với câu 10 từ; bạn đồng ý với từ bị đánh dấu sai ở ít nhất 80% mẫu thử.
3. **T3.3 Lộ trình cá nhân hóa.** Mỗi ngày "Hôm nay" tự xếp: bài được giao, thẻ đến hạn, 1 bài luyện điểm yếu, giới hạn 15 đến 30 phút theo lớp.
   - Nghiệm thu: không bao giờ đề xuất nội dung chưa duyệt hoặc vượt Unit học sinh đang học.
4. **T3.4 Gia sư AI.** Học sinh hỏi về bài đã học; chỉ trả lời dựa trên tài liệu đã duyệt của Unit; gợi ý từng bước thay vì đưa đáp án bài đang làm; giới hạn lượt; giáo viên xem nhật ký.
   - Nghiệm thu: trên 30 câu hỏi thử (gồm câu ngoài phạm vi và xin đáp án bài kiểm tra), 100% câu xin đáp án bài kiểm tra đang mở bị từ chối lịch sự.
5. **T3.5 Phụ huynh và game hóa.** Tài khoản phụ huynh chỉ xem, báo cáo tuần; chuỗi ngày học, huy hiệu.
   - Nghiệm thu: báo cáo tuần gửi đúng lịch, số liệu khớp bảng giáo viên.

### Giai đoạn 4: Vận hành lớp và mở rộng (khi có nhu cầu)

Lịch dạy, điểm danh, nhật ký buổi học, theo dõi học phí; nhiều giáo viên dùng chung ngân hàng câu hỏi; phân quyền theo trung tâm. Chỉ làm khi bạn có thêm giáo viên hoặc cần quản lý vận hành.

## Nội dung CLAUDE.md gợi ý

Đặt file này ở gốc repo ngay từ task T0.1. Viết bằng tiếng Anh cho phần kỹ thuật (Claude Code đọc tốt cả hai), giữ thuật ngữ tiếng Việt của ngành giáo dục. Cập nhật mục "Current phase" mỗi khi chuyển giai đoạn.

```markdown
# CTS English Tutor

English tutoring platform for Vietnamese students, grades 1-12 (GDPT 2018 curriculum).
Teachers/admins use the web app; students use the Expo mobile app (and the web).
Core feature: turn PDFs and scanned paper documents into lesson plans (giáo án, CV 5512),
grammar sheets, study materials and exercises, always reviewed by a teacher before students see them.
The full plan lives in docs/PLAN.md. Read it before starting a task.

## Current phase
Phase 0 (foundation). Do not build features from later phases.

## Repo layout
- apps/web       Next.js App Router (teacher, admin, student web)
- apps/mobile    Expo + Expo Router (student app, teacher document scanner)
- apps/api       Hono + @hono/zod-openapi on Cloudflare Workers
- apps/worker    Cloudflare Workflows + Queues for all AI and document jobs
- packages/shared  Zod schemas, types, scoring logic shared by web, mobile, api
- packages/db      Drizzle schema, migrations, seed data (curriculum JSON)
- packages/ai      Claude client wrapper, versioned prompts, pipelines
- packages/exporters  .docx and PDF export
- eval/            OCR and generation evaluation sets and scripts (private data, gitignored)

## Commands
- pnpm dev            run web, api, worker
- pnpm --filter mobile start
- pnpm test           Vitest, all packages
- pnpm typecheck && pnpm lint
- pnpm db:migrate / pnpm db:seed
- pnpm eval:ocr / pnpm eval:gen   (spends real API money; ask before running)

## Rules
- TypeScript strict. No `any` without a comment explaining why.
- Every API route validates input with Zod and checks role + ownership (owner_id). Add a test for access control on every new route.
- Students must never receive content whose status is not `approved`.
- AI calls only through packages/ai `callClaude()`: it logs ai_usage, enforces daily cost caps, handles retries.
- Long AI work runs in apps/worker as Cloudflare Workflows, never inside an API request.
- Model: `claude-opus-5-5` by default. Set `output_config.effort` explicitly (default is medium; use high for lesson plans and tests). Thinking cannot be disabled on this model; do not send budget_tokens.
- Use structured outputs (`output_config.format`) with JSON Schema generated from Zod. No assistant prefill. No forced tool_choice (`any`/`tool` returns 400).
- Always check `stop_reason` (including `refusal`) before reading content. Stream long requests.
- Prompts live in packages/ai/prompts/<name>.v<N>.ts. Never edit a released prompt in place; add a new version and record prompt_ref.
- Every generated item stores source references (document id + page) for teacher verification.
- Vietnamese UI text lives in i18n files (vi default, en secondary). Explanations for students are in Vietnamese.
- Never commit student data, API keys, or textbook scans. Secrets via .env (see .env.example).
- Mobile UI must work for grade-1 children: large tap targets (>= 48dp), minimal text, audio where possible.

## Domain glossary
- giáo án: lesson plan. CV 5512 format: I. Mục tiêu, II. Thiết bị dạy học và học liệu, III. Tiến trình dạy học
  (4 activities: Mở đầu, Hình thành kiến thức, Luyện tập, Vận dụng; each with a) Mục tiêu b) Nội dung c) Sản phẩm d) Tổ chức thực hiện)
- kiểm tra giữa kỳ / cuối kỳ: midterm / final tests. thi vào 10: grade-10 entrance exam (structure varies by province)
- mức độ: nhận biết, thông hiểu, vận dụng, vận dụng cao (difficulty levels in exam matrices)
- ma trận đề: exam blueprint (sections x question types x difficulty x points)
- Unit lessons (Global Success): Getting Started, A Closer Look 1, A Closer Look 2, Communication, Skills 1, Skills 2, Looking Back & Project

## Definition of done for a task
- Acceptance criteria from docs/PLAN.md met and listed in the PR description
- Tests added; pnpm test, typecheck, lint pass
- No new console errors on web; mobile screen checked on a small Android screen
```

Ngoài CLAUDE.md, lưu bản kế hoạch này vào `docs/PLAN.md` trong repo (xuất tài liệu này ra Markdown) để Claude Code đọc được tiêu chí nghiệm thu của từng task.

## Triển khai lên Cloudflare

Quyết định ngày 14/12/2026: production chạy thuần Cloudflare và bắt đầu ở gói miễn phí; local dùng `wrangler dev` (giả lập D1, R2, Queues, Workflows), không cần Docker.

| Thành phần | Local | Production trên Cloudflare |
| --- | --- | --- |
| Web Next.js | `next dev` | Workers qua `@opennextjs/cloudflare` (không dùng Node.js middleware) |
| API Hono | `wrangler dev` | Workers |
| Worker AI | `wrangler dev` (giả lập Queues, Workflows) | Workers + Queues + Workflows; Cloudflare Containers cho việc cần thư viện native |
| Cơ sở dữ liệu | D1 local của `wrangler dev` | Cloudflare D1 (SQLite), Drizzle |
| Tìm kiếm vector | Vectorize (gọi remote khi cần) hoặc bỏ qua | Cloudflare Vectorize, embedding 768 chiều từ Workers AI |
| File | Thư mục local của `wrangler dev` | R2 |
| Ảnh chụp tài liệu | Bỏ qua bước nén | Cloudflare Images |
| App mobile | Expo dev build | EAS Build, App Store, Google Play (không chạy trên Cloudflare) |

Lưu ý khi viết code: thiết kế cho gói miễn phí trước (10 ms CPU mỗi request, nên tách PDF lớn thành nhiều bước Workflow); Workers không có hệ thống file và không chạy thư viện native (`sharp`, `canvas`); mỗi bước Workflow nên ngắn và có thể chạy lại; secrets đặt bằng `wrangler secret put`.

## Rủi ro, bản quyền và dữ liệu học sinh

| Rủi ro | Ảnh hưởng | Cách giảm |
| --- | --- | --- |
| AI tạo đáp án sai hoặc vượt trình độ | Học sinh học sai | Bước kiểm định giải lại đề, bắt buộc duyệt, nút "Báo lỗi câu này" cho học sinh |
| OCR kém với ảnh mờ, chữ viết tay | Giáo viên mất thời gian sửa | Màn hình soát, trình quét tự làm phẳng, OCR dự phòng qua `OcrProvider` |
| Chi phí AI vượt dự kiến | Tốn tiền | Hạn mức ngày, cache, batch, không OCR lại file trùng |
| Phạm vi phình to | MVP trễ nhiều tháng | Cổng nghiệm thu từng giai đoạn, mục "Current phase" trong CLAUDE.md |
| App bị Apple từ chối | Trễ phát hành iOS | Chính sách quyền riêng tư, chức năng xóa tài khoản trong app, tài khoản demo cho người duyệt, khai báo đúng nhóm tuổi |
| Cấu trúc đề thi vào 10 thay đổi | Đề thi thử sai cấu trúc | Ma trận đề là dữ liệu, admin cập nhật mỗi năm theo thông báo của Sở GD&ĐT |

**Bản quyền sách giáo khoa.** Sách Global Success và các bộ khác có bản quyền của nhà xuất bản. Dùng file sách để soạn bài cho học sinh của mình trong hệ thống riêng tư là rủi ro thấp, nhưng không nên: đăng lại nguyên văn trang sách, bài đọc dài hoặc audio gốc cho người ngoài; hay bán nội dung đó. Thiết kế: tài liệu nguồn chỉ giáo viên sở hữu nhìn thấy; nội dung giao học sinh là bài tập và tài liệu tự biên soạn; nếu sau này thương mại hóa cho giáo viên khác thì nên hỏi ý kiến luật sư.

**Dữ liệu cá nhân của học sinh.** Hầu hết người dùng là trẻ vị thành niên, thuộc phạm vi Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân và Luật Bảo vệ dữ liệu cá nhân 2025 (cần kiểm tra quy định hiện hành trước khi phát hành). Tối thiểu cần làm:

- Thu ít dữ liệu nhất: tên, lớp, trường; không bắt buộc email hay số điện thoại của học sinh.
- Ghi nhận đồng ý của phụ huynh (bảng `consents`) trước khi kích hoạt tài khoản học sinh, nêu rõ dữ liệu nào được gửi tới dịch vụ AI.
- Không gửi tên thật của học sinh vào prompt; dùng mã nội bộ khi gọi Claude chấm bài.
- Ghi âm giọng nói chỉ lưu trong thời gian cần thiết (ví dụ 30 ngày) rồi tự xóa.
- Chức năng xuất và xóa toàn bộ dữ liệu của một học sinh theo yêu cầu.
- Mã hóa kết nối, sao lưu DB hằng ngày, URL file có hạn.

## Cách giao kế hoạch cho Claude Code

Giao từng task một, theo đúng thứ tự mã task, mỗi task một nhánh và một pull request; bạn kiểm tra tiêu chí nghiệm thu trước khi merge.

1. Tạo repo GitHub riêng tư, thêm `CLAUDE.md` (mục trên) và `docs/PLAN.md` (xuất tài liệu này ra Markdown).
2. Chuẩn bị trước những thứ chỉ bạn làm được: khóa Claude API (hoặc đăng nhập bằng `ant auth login`), tài khoản Cloudflare (gói miễn phí là đủ để bắt đầu), Expo/EAS, Apple Developer, Google Play; bộ 20 đến 30 trang mẫu kèm bản chép đúng cho T1.1; một giáo án CV 5512 bạn tự soạn làm mẫu chuẩn.
3. Mở mỗi phiên Claude Code bằng một lời nhắn theo mẫu dưới đây, yêu cầu nó lập kế hoạch trước khi viết code với các task lớn (T1.3, T1.8, T1.9, T1.13).
4. Sau mỗi giai đoạn, cập nhật "Current phase" trong CLAUDE.md và ghi các quyết định mới vào `docs/DECISIONS.md`.

```markdown
Task T1.3 from docs/PLAN.md: preprocessing and extraction (pipeline steps 2 and 3).
Read CLAUDE.md and the "Pipeline AI" section of docs/PLAN.md first.
Propose a short plan (files, schemas, job flow) and wait for my OK before writing code.
Acceptance criteria are listed under T1.3; show how each one is verified
(test name or eval command output) in the PR description.
Do not run pnpm eval:ocr without asking me; it costs money.
```

Nếu bạn muốn, tôi có thể tạo sẵn repo với CLAUDE.md, `docs/PLAN.md` và khung monorepo của task T0.1 để bạn bắt đầu ngay.
