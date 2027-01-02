# Kiến trúc hiện tại

Những gì đã xây và đang chạy, tính đến T1.11 (24/12/2026). Kiến trúc dự kiến cho các giai đoạn sau nằm trong `PLAN.md`.

## Thành phần

```text
apps/web (Next.js, OpenNext)      apps/mobile (Expo Router)
        │  /api/* rewrite                 │  gọi thẳng, cookie qua Better Auth Expo client
        ▼                                 ▼
apps/api (Hono trên Workers) ── D1 cts-english-tutor-db
        │  AI_QUEUE.send({ jobId })
        ▼
Queue cts-ai-jobs ──► apps/worker (queue consumer)
                          │  AI_JOB_WORKFLOW.create({ id: jobId })
                          ▼
                      AiJobWorkflow (Cloudflare Workflows) ── packages/ai callClaude ──► Claude API
                          └── đọc/ghi ai_jobs, ai_usage trên D1
```

| Thư mục           | Vai trò                                                                                                                                      | Chạy ở đâu          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `apps/web`        | Trang giáo viên, admin, học sinh. Server component gọi API qua `serverApi`, kiểm tra vai trò rồi chuyển trang.                               | Workers (OpenNext)  |
| `apps/mobile`     | App hợp nhất cho cả 3 vai trò (Học sinh, Giáo viên, Admin). Expo Router + `Stack.Protected` chọn không gian theo role (`student`, `teacher`, `teacher-pending`, `admin`; Admin chuyển qua lại được chế độ Giáo viên). Dùng `react-native-reanimated`, `react-native-gesture-handler`, `expo-haptics`, `@react-native-community/datetimepicker`, chụp/tải tài liệu (`expo-image-picker`, `expo-document-picker`, `expo-crypto`), Share Sheet gốc (`Share` / `expo-clipboard`), Dark Mode (`system`/`light`/`dark`). | Thiết bị            |
| `apps/api`        | Mọi route dưới `/api`. Xác thực, phân quyền (chặn giáo viên chưa được duyệt với `403 teacher_pending_approval`), ghi dữ liệu, tạo job AI, avatar R2.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Worker `cts-api`    |
| `apps/worker`     | Nhận hàng đợi, chạy mỗi job thành một instance Workflow. Logic các bước ở `src/runner.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Worker `cts-worker` |
| `packages/shared` | Zod schema, kiểu, API client có kiểu, chuỗi giao diện vi/en, bảng màu Rose Berry & Soft Blush.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Dùng chung          |
| `packages/db`     | Drizzle schema (38 bảng), migration `0000`–`0009`, seed chương trình học.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Dùng chung          |
| `packages/ai`     | `callClaude`, cấu hình model và giá, hạn mức ngày, prompt có phiên bản, pipeline.                                                            | Dùng chung (worker) |

## API

| Route                                                                                                              | Ai được gọi               | Ghi chú                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`, `GET /api/meta/roles`                                                                           | Mọi người                 |                                                                                                                                          |
| `GET, POST /api/auth/*`                                                                                            | Mọi người                 | Better Auth: đăng nhập email (giáo viên, admin) hoặc username (học sinh), đăng xuất, phiên. Đăng ký công khai bị tắt.                    |
| `GET /api/me`                                                                                                      | Đã đăng nhập              | Trả thêm `image` và `teacherStatus` (`pending`/`approved`/`rejected`)                                                                    |
| `POST /api/teacher/register`                                                                                       | Mọi người                 | Giáo viên tự đăng ký đề xuất hồ sơ (`status = pending`, khóa API dạy học cho đến khi Admin duyệt)                                        |
| `GET, PATCH /api/teacher/profile`                                                                                  | GV (mọi trạng thái), Admin | Xem/cập nhật hồ sơ, SĐT, ngân hàng, địa chỉ, giới thiệu, khối dạy; gửi duyệt lại (`resubmit: true`) khi bị từ chối                       |
| `PUT /api/me/avatar`, `GET /api/avatars/:userId`                                                                   | Đã đăng nhập / Công khai  | Tải ảnh đại diện lên R2 (`avatars/<userId>`, tối đa 2 MB JPEG/PNG/WebP) và phục vụ ảnh đại diện                                          |
| `GET /api/admin/overview?month=`                                                                                   | Admin                     | Tổng quan hệ thống: số GV (kèm `pendingTeacherCount`), HS, tác vụ AI đang chạy/lỗi, chi phí AI ngày/tháng, hạn mức ngày, học phí        |
| `GET, POST /api/admin/teachers`, `PATCH /api/admin/teachers/:id`, `POST /api/admin/teachers/:id/review`            | Admin                     | Danh sách GV (kèm trạng thái & hồ sơ, ưu tiên `pending`), tạo GV (`approved`), sửa hồ sơ/mật khẩu (PBKDF2), phê duyệt hoặc từ chối      |
| `GET, POST /api/teacher/students`, `GET, PATCH /api/teacher/students/:id`                                          | Giáo viên                 | Chỉ học sinh của mình; sửa tên, khối, tên/SĐT phụ huynh, ghi chú riêng (`student_profiles`); của người khác trả 404                      |
| `GET, POST /api/teacher/invites`                                                                                   | Giáo viên (GET: GV/Admin) | Mã mời cho học sinh tự tạo tài khoản và xem 50 mã mời gần đây                                                                            |
| `POST /api/invites/redeem`                                                                                         | Mọi người                 | Đổi mã mời lấy tài khoản học sinh                                                                                                        |
| `GET /api/content/:id`                                                                                             | Đã đăng nhập              | Học sinh chỉ thấy nội dung `approved` của giáo viên mình                                                                                 |
| `POST /api/jobs/sample`, `GET /api/jobs`, `GET /api/jobs/:id`                                                      | Giáo viên, admin          | Job AI; giáo viên chỉ thấy job của mình                                                                                                  |
| `GET /api/curriculum/overview`                                                                                     | Giáo viên, admin          | Tổng hợp khối lớp 1-12, bộ sách và số lượng Unit (phục vụ trang `/admin/curriculum` trên web và mobile)                                  |
| `GET /api/curriculum/units?gradeLevel=`                                                                            | Giáo viên, admin          | Danh sách Unit của một lớp (chọn Unit khi tải tài liệu)                                                                                  |
| `POST /api/documents/uploads`                                                                                      | Giáo viên, admin          | Khai tệp (SHA-256, kích thước, loại); trả 409 `duplicate` nếu đã có, nếu không trả URL tải lên cho từng tệp                              |
| `PUT /api/uploads/:token`                                                                                          | Ai giữ URL                | Không cần phiên: token ký HMAC (chủ, tài liệu, số thứ tự, SHA-256, kích thước, hạn 1 giờ); byte đi thẳng vào R2                          |
| `POST /api/documents`                                                                                              | Giáo viên, admin          | Kiểm tra mọi tệp đã nằm trong R2 đúng băm rồi ghi `source_documents`                                                                     |
| `GET /api/documents`, `GET /api/documents/:id`                                                                     | Giáo viên, admin          | Thư viện: tìm theo tên, lọc lớp/Unit/trạng thái; giáo viên chỉ thấy tài liệu của mình                                                    |
| `GET /api/documents/:id/files/:index`                                                                              | Giáo viên, admin          | Tải tệp gốc từ R2                                                                                                                        |
| `POST /api/documents/:id/extract`, `GET /api/documents/:id/extraction`                                             | Giáo viên, admin          | Bắt đầu đọc tài liệu (job `extract`, chỉ đọc trang chưa có chữ; 409 khi đang chạy/đã xong); xem tiến độ và chữ từng trang                |
| `POST, GET /api/questions`, `GET, PATCH /api/questions/:id`                                                        | Giáo viên, admin          | Ngân hàng câu hỏi: thêm (kiểm bằng `questionSchema`), lọc lớp/Unit/dạng/mức độ/kỹ năng/trạng thái, duyệt hoặc lưu trữ                    |
| `POST, GET /api/question-sets`, `GET /api/question-sets/:id`                                                       | Giáo viên, admin          | Bộ bài tập từ câu đã duyệt (tạo `content_items` loại `exercise_set`, `approved`)                                                         |
| `POST /api/question-sets/:id/assignments`                                                                          | Giáo viên, admin          | Giao cho học sinh của chính giáo viên sở hữu bộ, kèm hạn nộp; giao lại thì bỏ qua                                                        |
| `GET /api/me/assignments`                                                                                          | Học sinh                  | Bài được giao, chỉ bộ có nội dung `approved`; kèm kỹ năng chính và số câu đã làm                                                         |
| `POST /api/me/assignments/:id/attempt`, `GET /api/me/attempts/:id`                                                 | Học sinh                  | Bắt đầu hoặc làm tiếp (một lượt mỗi bài giao); câu hỏi không kèm đáp án; kết quả sau khi nộp                                             |
| `PUT /api/me/attempts/:id/answers`, `POST /api/me/attempts/:id/submit`                                             | Học sinh                  | Lưu nháp; nộp thì chấm trên server bằng `packages/shared/src/grading.ts`, bài có câu viết/nói ở trạng thái `submitted`, còn lại `graded` |
| `GET /api/attempts/:id`, `PATCH /api/attempts/:id/answers/:questionId`                                             | Giáo viên (chủ bộ), admin | Xem bài làm của học sinh; chấm câu viết/nói hoặc sửa điểm (`answers.teacher_override`), cập nhật tổng điểm                               |
| `GET /api/teacher/results/students`, `GET /api/teacher/results/students/:id`                                       | Giáo viên, admin          | Tổng quan lớp (số bài giao, đã nộp, quá hạn, bài chờ chấm, điểm TB thang 10) và kết quả từng học sinh                                    |
| `GET /api/teacher/schedule?from=&to=`, `GET /api/teacher/tuition?month=`                                           | Giáo viên, admin          | Buổi học, lịch cố định, kỳ thi trong khoảng ngày (tối đa 62 ngày); tiền từng tháng theo học sinh                                         |
| `PUT, DELETE /api/teacher/tuition/:studentId/:month`                                                               | Giáo viên, admin          | Ghi, sửa hoặc xoá khoản học phí đã thu của một tháng                                                                                     |
| `POST /api/teacher/slots`, `PATCH, DELETE /api/teacher/slots/:id`                                                  | Giáo viên, admin          | Lịch cố định hằng tuần; sửa hoặc dừng từ một ngày, các buổi trước đó giữ nguyên                                                          |
| `PUT /api/teacher/slots/:id/sessions/:date`, `POST /api/teacher/sessions`, `PUT, DELETE /api/teacher/sessions/:id` | Giáo viên, admin          | Sửa, dời, huỷ một buổi; thêm buổi lẻ; chỉ xoá được buổi lẻ                                                                               |
| `POST /api/teacher/exams`, `PUT, DELETE /api/teacher/exams/:id`                                                    | Giáo viên, admin          | Lịch thi và phần cần ôn của học sinh                                                                                                     |
| `GET /api/me/schedule?from=&to=`                                                                                   | Học sinh                  | Lịch học và kỳ thi của mình, không kèm học phí                                                                                           |
| `GET /api/me/review`                                                                                               | Học sinh                  | Kỳ thi sắp tới và danh sách câu trả lời sai gần đây (tối đa 25 câu) kèm lời giải để ôn lại                                               |

Mỗi route kiểm tra đầu vào bằng Zod (`packages/shared`) và có test quyền truy cập trong `apps/api/src/access.test.ts`.

## Thời khoá biểu và học phí (T4.1)

`schedule_slots` giữ lịch cố định hằng tuần; các buổi của nó được tính ra khi đọc (`expandSessions` trong `packages/shared/src/schedule.ts`), không ghi sẵn vào D1. `class_sessions` chỉ có dòng khi giáo viên sửa một buổi (khóa `slot_id` + `slot_date`), điểm danh (`attendance`: `scheduled | present | absent | late`, migration `0009`) hoặc thêm buổi lẻ, và dòng đó thay buổi được tính ra. Đổi giờ hay học phí từ một ngày thì đóng lịch cũ, mở lịch mới (`db.batch`), nên tiền các tháng trước không đổi. Ngày là chuỗi `YYYY-MM-DD`, giờ là số phút từ 0 giờ, đều theo giờ Việt Nam. `student_exams` giữ lịch thi.

## Hồ sơ & phê duyệt giáo viên (v2, migration `0009`)

`teacher_profiles` lưu trạng thái duyệt (`pending | approved | rejected`), thông tin liên hệ (`phone`, `address`, `bio`, `grade_levels`) và thông tin ngân hàng (`bank_name`, `bank_account_number`, `bank_account_holder`) dùng để tự động điền vào phiếu báo học phí. Giáo viên cũ chưa có dòng `teacher_profiles` mặc định được coi là `approved`. Middleware `requireRole` chặn giáo viên chưa được duyệt khỏi các route dạy học (`403 teacher_pending_approval`); riêng `/api/teacher/profile` dùng `requireAnyTeacher`. Ảnh đại diện lưu tại R2 key `avatars/<userId>`.

## Thu học phí (T4.2)

`tuition_payments` có một dòng cho mỗi học sinh và tháng, `amount` là tổng tiền đã nhận cho tháng đó (đóng nhiều lần thì sửa thành tổng). Số còn nợ không lưu: `tuitionBalance` (`packages/shared/src/tuition.ts`) lấy tiền các buổi trừ `amount`, nên sửa buổi học sau khi thu thì số nợ tự đổi. `GET /api/teacher/tuition` kèm nợ của 12 tháng trước tháng đang xem (`debtMonths`), không tính tháng chưa tới; tháng đóng dư được trừ sang tháng sau. Phiếu báo ở `/print/tuition?month=&student=` dùng lại route này; app không tự gửi cho phụ huynh. Thông tin chuyển khoản chỉ nằm trong `localStorage` của trình duyệt, khoá theo id người dùng.

## Tải tài liệu lên (T1.2)

1. Trình duyệt tính SHA-256 từng tệp, gửi `POST /api/documents/uploads` với tên, lớp, Unit, danh sách tệp. Tài liệu trùng (cùng giáo viên, cùng băm) bị báo ngay, chưa tải byte nào.
2. Với mỗi tệp, trình duyệt `PUT` lên URL được cấp. API kiểm tra token và `content-length`, rồi đẩy luồng byte vào R2 tại `documents/<chủ>/<id tài liệu>/<số thứ tự>` kèm SHA-256; R2 từ chối nếu byte không khớp.
3. `POST /api/documents` kiểm tra từng tệp trong R2 (kích thước, SHA-256) rồi ghi `source_documents` với `status = uploaded`.

URL tải lên mặc định là đường dẫn tương đối, đi qua proxy `/api` của web (Next.js cho phép body tới 100 MB). Production nên đặt `UPLOAD_BASE_URL` là địa chỉ công khai của API để tệp lớn không đi qua Worker của web. Một PDF là một tệp; ảnh chụp nhiều trang là nhiều tệp theo thứ tự trang. Trang web: `/teacher/documents` (tải lên, thư viện), `/teacher/jobs` (trạng thái job AI), `/teacher/documents/[id]` (đọc tài liệu, tiến độ, chữ từng trang).

## Giao diện web

Mọi trang dùng component trong `apps/web/src/components` và token trong `app/globals.css`; quy tắc ở `DESIGN.md`. `components/templates` là mẫu trang chưa nối dữ liệu, xem tại `/ui-kit` (chỉ khi chạy dev). Khu `/admin` hiển thị tổng quan hệ thống, quản lý giáo viên (`teacher-manager.tsx`) và tổng hợp khung chương trình (`/admin/curriculum`).

## Mobile đa vai trò và thông báo học phí dùng chung

- `packages/shared/src/tuition-notice.ts` chứa logic tạo nội dung tin nhắn báo học phí dùng chung giữa web (`/print/tuition`) và mobile (Share Sheet gốc + sao chép).
- `apps/mobile` dùng `AppSessionProvider` (`src/lib/session.tsx`) để tải `/api/me` và giữ trạng thái chuyển đổi `adminMode` (`admin` ↔ `teacher`). `ThemeProvider` (`src/lib/theme.tsx`) lưu chế độ `system | light | dark` qua `SecureStore` (fallback `localStorage` trên web) và đồng bộ `StatusBar`.
- Camera scan nhiều trang và chọn ảnh/PDF (`src/app/teacher/document/upload.tsx`) tính SHA-256 trên byte gốc bằng `expo-crypto`, sau đó dùng lại đúng quy trình `POST /api/documents/uploads` → `PUT` R2 → `POST /api/documents`.

## Schema nội dung (T1.7)

`packages/shared/src/content`: Zod cho mọi nội dung AI sinh và giáo viên duyệt. Cùng schema vừa là JSON Schema gửi Claude (structured outputs, qua `betaZodOutputFormat`), vừa kiểm tra kết quả trước khi ghi `content_versions.body`.

| Schema                                          | Dùng cho                                                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `lessonPlan5512Schema`, `tutorLessonPlanSchema` | Giáo án CV 5512 (I, II, III với 4 hoạt động, mỗi hoạt động a b c d) và giáo án gia sư; `lessonPlanSchema` là union theo `template` |
| `grammarSheetSchema`                            | Bảng ngữ pháp: 3 dạng câu, cách dùng, dấu hiệu, lỗi hay gặp                                                                        |
| `vocabListSchema`                               | Từ vựng: IPA, loại từ, nghĩa, ví dụ, từ liên quan                                                                                  |
| `questionSchema`, `exerciseSetSchema`           | 11 dạng câu hỏi (union theo `type`), bộ bài tập                                                                                    |
| `contentBodySchemas`                            | Schema của `content_versions.body` theo loại nội dung                                                                              |

Mọi phần sinh ra có `sources` (`documentId`, `page`, `locator`) để giáo viên đối chiếu trang gốc. Giải thích cho học sinh nằm ở các trường `...Vi`.

## Đăng nhập

- Better Auth 1.7, adapter Drizzle. Bảng `users`, `sessions`, `accounts`, `verifications`, thêm `invite_codes`.
- Mật khẩu băm PBKDF2-SHA256 100.000 vòng bằng Web Crypto (`apps/api/src/auth/password.ts`) để nằm trong giới hạn CPU của Workers.
- Học sinh không có email: tài khoản dùng username, email nội bộ `<username>@students.invalid`.
- Admin đầu tiên tạo bằng script `create-admin` trên máy chủ dự án (mật khẩu không qua Claude).

## Luồng job AI

1. API ghi một dòng `ai_jobs` (`queued`) rồi gửi `{ jobId }` vào queue `cts-ai-jobs`.
2. Worker nhận thông điệp, tạo instance `AiJobWorkflow` với id = job id (gửi trùng thì bỏ qua).
3. Workflow chạy các bước có tên: nạp job, gọi Claude (thử lại 3 lần, giãn cách 30 s, 60 s, 120 s), lưu kết quả vào `ai_jobs.output`.
4. `callClaude` kiểm tra hạn mức ngày trước khi gọi. Vượt hạn mức: job chuyển `waiting_budget`, Workflow ngủ đến 0 giờ (giờ Việt Nam) rồi thử lại, tối đa 7 ngày.
5. Mỗi lần gọi ghi một dòng `ai_usage` (token, model thật sự trả lời, chi phí micro-USD), kể cả khi Claude từ chối hoặc trả lời hỏng.

Job `extract` (T1.3, `apps/worker/src/extract.ts`): nạp tài liệu, tải tệp từ R2 lên Files API của Claude (PDF một lần; ảnh theo nhóm), rồi đọc từng nhóm 6 trang qua `OcrProvider` (`packages/ai/src/ocr.ts`, prompt `extract.v1`). Nhóm đầu của PDF cho biết số trang; các nhóm sau chạy 3 nhóm song song, mỗi nhóm lưu ngay vào `document_pages` (`ocr_markdown`, `layout`, `ocr_confidence`, `ocr_uncertain`, `printed_page_no`) hoặc ghi `ocr_error` cho trang của nhóm lỗi. Tài liệu chuyển `extracting` rồi `review` (hoặc `failed` khi không trang nào đọc được). Worker cần binding R2 `FILES` (cùng bucket với API). Tệp trên Files API hết hạn sau 8 ngày.

Thêm loại job mới: thêm vào `AI_JOB_TYPES` (cần migration), viết prompt `packages/ai/prompts/<name>.v1.ts` và pipeline, thêm một `case` trong `apps/worker/src/runner.ts`.

## Tài nguyên Cloudflare

| Tài nguyên        | Tên                                                                      | Trạng thái                                                                      |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| D1                | `cts-english-tutor-db` (id `96c60864-3360-4203-8e75-ba753b2888f6`, APAC) | Đã tạo; migration 0000 đến 0009 và seed đã áp dụng                              |
| Worker            | `cts-api`                                                                | Đã deploy 02/01/2027: https://cts-api.cts-web.workers.dev (`pnpm deploy:cloud`) |
| Worker + Workflow | `cts-worker`, workflow `cts-ai-job`                                      | Chưa deploy                                                                     |
| Queue             | `cts-ai-jobs`                                                            | Chưa tạo                                                                        |
| R2                | `cts-english-tutor-files` (binding `FILES` của API)                      | Chưa tạo (local dùng R2 giả lập của `wrangler dev`)                             |
| Vectorize, Images |                                                                          | Thêm ở giai đoạn 1                                                              |

Secret: `BETTER_AUTH_SECRET` (api), `ANTHROPIC_API_KEY` (worker). Biến: `BETTER_AUTH_URL`, `TRUSTED_ORIGINS`, `UPLOAD_BASE_URL` (api), `AI_DAILY_CAP_USD` (worker, mặc định 2).

## Chạy local

`pnpm dev` chạy web (cổng 3000) và một `wrangler dev` chứa cả API lẫn worker (cổng 8787), để queue và D1 local dùng chung. Không có khóa Claude thật thì chạy `node apps/worker/scripts/mock-claude.mjs` và đặt `ANTHROPIC_BASE_URL=http://localhost:9999` trong `apps/worker/.dev.vars`.

## Xuất Word và PDF (T1.11)

- `apps/web/src/lib/export`: dùng thư viện `docx`, chạy trong trình duyệt (`import()` khi bấm nút) để không tốn CPU của Worker (gói miễn phí giới hạn 10 ms mỗi request). `common.ts` chứa thiết lập trang, `worksheet.ts` là phiếu bài tập, `lesson-plan.ts` là giáo án CV 5512 và gia sư, `worksheet-text.ts` chứa phần chữ dùng chung với trang in.
- `/print/sets/:id` (ngoài khung app): bản in A4 với `@page`, để lưu PDF bằng hộp thoại in.
