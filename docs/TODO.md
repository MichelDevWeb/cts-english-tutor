# Việc còn tồn đọng (backlog)

Danh sách việc chưa làm hoặc làm dở, để xử lý sau (ví dụ bằng Claude Code CLI).
Mỗi mục ghi: việc gì, vì sao chưa làm, cách làm. Khi xong một mục, xoá nó trong cùng PR.

Cập nhật lần cuối: 2026-12-29, sau T4.2.

## Cần chính bạn làm (cần tài khoản, thiết bị hoặc quyết định của bạn)

- [ ] **Đối chiếu tên Unit với sách in.** `packages/db/seed/series/global-success.json` đang `verified: false`: tên Unit lớp 1-12 được soạn từ trí nhớ, chưa kiểm tra. Sửa file, đổi `verified: true`, rồi chạy lại seed (local: `pnpm db:seed`; D1 thật: `pnpm --filter @cts/api db:seed:remote`, seed dùng `INSERT OR IGNORE` nên tên đã có sẽ không bị ghi đè: cần thêm bước UPDATE hoặc migration dữ liệu nếu sửa tên Unit đã nạp).
- [x] **Đưa API lên Cloudflare:** xong 30/12/2026, https://cts-api.cts-web.workers.dev. Chạy lại `pnpm deploy:cloud` (`apps/api/scripts/deploy-cloud.ts`) mỗi khi cần cập nhật. Khi có web và domain: sửa hai giá trị `--var` trong script (`BETTER_AUTH_URL`, `TRUSTED_ORIGINS`) và đặt `UPLOAD_BASE_URL`.
- [ ] **Deploy API từ GitHub, không cần máy Mac:** thêm hai secret của repo (Settings > Secrets and variables > Actions): `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN` (Account API token, chỉ các quyền Workers Scripts Edit, D1 Edit, Queues Read). Sau đó mỗi lần cần cập nhật: Actions > Deploy API > Run workflow trên `main` (`.github/workflows/deploy-api.yml`). Workflow chạy migration rồi deploy `cts-api`, không tạo tài khoản và không in mật khẩu.
- [ ] **Tạo tài khoản admin trên D1 thật.** `pnpm --filter @cts/api create-admin -- --email <email> --name "<tên>" --remote` (cần `npx wrangler login` trước). Mật khẩu chỉ được băm trên máy bạn.
- [ ] **Đăng nhập Google** (kế hoạch có, chưa làm): tạo OAuth client trên Google Cloud Console, rồi thêm `socialProviders.google` vào `apps/api/src/auth/auth.ts` với `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` qua `wrangler secret put`.
- [ ] **Nghiệm thu T0.5 trên thiết bị thật:** đăng nhập cùng một tài khoản trên web và Expo Go (Android thật, iOS thật hoặc giả lập). Môi trường cloud của Claude không có thiết bị; đã kiểm tra bản web của app ở khung 360x640 và đóng gói Android thành công. Cách chạy: `cd apps/api && npx wrangler dev --ip 0.0.0.0`, tạo `apps/mobile/.env` với `EXPO_PUBLIC_API_URL=http://<IP-máy-tính>:8787`, rồi `pnpm --filter @cts/mobile start` và quét QR bằng Expo Go. Nếu đăng nhập trên điện thoại bị từ chối vì origin, thêm origin mà Expo Go gửi (ví dụ `exp://<IP>:8081`) vào `TRUSTED_ORIGINS` trong `apps/api/wrangler.jsonc`.
- [ ] **Giáo án CV 5512 mẫu của bạn** (nghiệm thu T1.7, và làm mẫu chuẩn cho T1.8): gửi một giáo án bạn tự soạn; thêm vào `packages/shared/src/content/fixtures.ts` và test round-trip. Hiện test dùng một giáo án mẫu do Claude viết theo đúng khung.
- [ ] **Thông báo đẩy khi giao bài** (nghiệm thu T1.12 còn thiếu): cần Expo development build có `projectId` của EAS (`eas init`) và điện thoại thật. Cách làm: `npx expo install expo-notifications`, app gửi Expo push token lên API (bảng mới `push_tokens`), API gọi `https://exp.host/--/api/v2/push/send` sau khi giao bài.
- [ ] **Đo nghiệm thu T1.3 bằng khóa Claude thật** (sau T1.1): CER, dấu tiếng Việt, bảng, thời gian 10 trang. `pnpm eval:ocr` chưa viết (thuộc T1.1) và tốn tiền: hỏi trước khi chạy. Nếu Claude đếm sai trang trong PDF hoặc chi phí tài liệu dài quá cao, chuyển sang tách PDF trên server (cần gói Workers Paid để tăng `limits.cpu_ms`, hoặc Containers).
- [ ] **T1.1 cần bộ trang mẫu của bạn:** 20 đến 30 trang (PDF có chữ, PDF scan, ảnh chụp điện thoại, bảng, chữ viết tay, đề cũ) kèm bản chép đúng, đặt trong `eval/data/` (không đưa lên git).

## Kỹ thuật, có thể giao cho Claude

- [ ] **Ảnh HEIC và ảnh lớn khi đọc tài liệu (T1.3):** Claude không đọc HEIC, trang HEIC đang báo lỗi `unsupported_image_type`. Cần bước 2 của pipeline: Cloudflare Images (xoay theo EXIF, đổi sang JPEG, nén còn khoảng 1.500 px), hoặc chuyển HEIC sang JPEG ngay trên trình duyệt/app trước khi tải lên.
- [ ] **PDF rất lớn khi tải lên Files API (T1.3):** Worker đọc cả tệp vào bộ nhớ (giới hạn 128 MB) trước khi gửi; PDF gần 100 MB có thể vượt. Cách làm: gửi multipart dạng stream, hoặc hạ `MAX_PDF_BYTES`.
- [ ] **`has_text_layer` và ảnh trang (T1.3, bước 2):** chưa kiểm tra PDF có lớp chữ (Claude tự đọc lớp chữ khi nhận PDF) và chưa lưu ảnh từng trang để hiện cạnh chữ ở màn hình soát T1.5; T1.5 có thể hiện trang PDF bằng trình xem PDF của trình duyệt.

- [ ] **Deploy web lên Cloudflare** (`pnpm --filter @cts/web deploy`), sau khi API đã chạy ở đó; đặt `API_URL` và thêm địa chỉ web vào `TRUSTED_ORIGINS` của API.
- [ ] **Đo CPU khi đăng nhập trên gói Free** (giới hạn 10 ms mỗi request): 5 lần đăng nhập lần lượt trên API thật đều được; chưa thử nhiều người cùng lúc, chưa xem CPU trong log Worker.
- [ ] **Xoá tài khoản thử `...@cts.test` và `hocsinh.*` trên D1 thật** trước khi có học sinh thật.
- [ ] **Xoá các nhánh đã merge trên GitHub** (`t0.2-database`, `cloudflare-target`, `t0.3-curriculum-seed`, `d1-remote-db`, `t0.4-auth`, ...). Phiên cloud không có quyền xoá nhánh.
- [ ] **Rate limit đăng nhập dùng chung giữa các isolate.** Better Auth đang giới hạn tần suất trong bộ nhớ, mỗi isolate Workers một bộ đếm riêng. Khi có người dùng thật: chuyển sang lưu ở D1 (`rateLimit.storage: "database"`) hoặc Cloudflare Rate Limiting.
- [ ] **Đổi mật khẩu học sinh / đặt lại mật khẩu.** Giáo viên chưa có route đặt lại mật khẩu cho học sinh của mình; học sinh không có email nên không dùng được "quên mật khẩu".
- [ ] **Seed sinh SQL thủ công cho D1 thật.** Lần nạp đầu lên D1 thật được làm qua Cloudflare connector bằng câu lệnh gọn (JSON + `json_each`) vì file `seed.sql` 278 KB quá lớn để gửi qua connector. Khi chạy từ máy có wrangler, dùng `db:seed:remote` như thường.
- [ ] **API client sinh từ OpenAPI** (kế hoạch T0.5 ghi như vậy). Hiện là client viết tay có kiểu trong `packages/shared/src/api-client.ts`, dùng chung Zod schema với API. Khi số route tăng (giai đoạn 1): chuyển route sang `@hono/zod-openapi`, xuất `/api/openapi.json`, sinh client.
- [ ] **Proxy /api của web khi deploy:** `next.config.ts` rewrite sang `API_URL`. Trên Cloudflare nên đổi sang Service Binding (web Worker gọi thẳng API Worker) để tránh một lượt request qua Internet; đặt `API_URL` trong vars của `apps/web/wrangler.jsonc`.
- [ ] **Chọn ngôn ngữ (vi/en)** trên web và mobile: chuỗi đã nằm trong `packages/shared/src/i18n`, chưa có nút đổi.
- [ ] **Biểu tượng tab mobile** đang dùng emoji; thay bằng bộ icon (expo-symbols hoặc ảnh) khi có thiết kế.
- [ ] **Deploy worker** (`pnpm --filter @cts/worker deploy`) sau khi có queue và secret ở trên.
- [ ] **Giới hạn CPU 10 ms của gói Free với job lớn.** Job mẫu nhỏ nên không sao. Giáo án/đề (giai đoạn 1) trả về nhiều token; phân tích luồng stream có thể vượt 10 ms CPU mỗi bước Workflow. Đo khi làm T1.7; nếu vượt, chia nhỏ bước hoặc lên Workers Paid (5 USD/tháng).
- [ ] **Hàng đợi lỗi (dead-letter queue)** cho `cts-ai-jobs`: hiện thông điệp lỗi quá 5 lần bị bỏ (job vẫn ở `queued`). Thêm DLQ hoặc cron quét job `queued` quá lâu.
- [ ] **Nút tạo job mẫu trên web:** trang `/teacher/jobs` đã liệt kê job (T1.2), chưa có nút tạo job mẫu; không cần cho người dùng, chỉ tiện khi thử.
- [ ] **Tìm kiếm chung và thông báo:** có trong bản thiết kế 29/12/2026 nhưng cần API riêng, chờ chủ dự án chọn thời điểm.
- [ ] **Bài "nghe rồi chọn hình" cho lớp 1 đến 5:** cần dạng câu hỏi mới, hình và âm thanh; có trong bản thiết kế 29/12/2026.
- [ ] **Xem app trên điện thoại thật:** giao diện mới (UI-7) mới kiểm tra trên Expo web; cần xem font, icon app, bàn phím và vùng an toàn trên một máy Android nhỏ. APK thử: chạy workflow "Android test APK" trên GitHub Actions rồi tải artifact `cts-english-test-apk`.
- [ ] **Xoá tài liệu** (T1.2 chưa làm): route `DELETE /api/documents/:id` xoá dòng `source_documents` (trang, đoạn xoá theo cascade) và các tệp trong R2 dưới `storageKey`. Cần trước khi giáo viên dùng thật, vì tài liệu trùng chặn tải lại.
- [ ] **Dọn tệp tải lên dở:** tệp đã `PUT` mà không gọi `POST /api/documents` nằm lại trong R2 dưới `documents/<chủ>/<id>/` mà không có dòng trong D1. Thêm cron (Worker Cron Trigger) liệt kê tiền tố, xoá thư mục cũ hơn 1 ngày không có tài liệu.
- [ ] **Tìm tài liệu không phân biệt hoa thường có dấu:** `lower()` của SQLite chỉ gộp chữ ASCII ("Đề" và "đề" khác nhau). Khi cần: thêm cột `title_search` (chữ thường, bỏ dấu) ghi lúc tạo tài liệu.
- [ ] **Nhận ra trùng trên web không ghi lỗi console:** API trả 409 khi trùng, trình duyệt ghi dòng "Failed to load resource 409". Đúng ý, nhưng nếu cần console sạch hoàn toàn thì đổi sang 200 `{ duplicate }`.
- [ ] **Ghi giá cache-write riêng trong `ai_usage`:** bảng chưa có cột này, đang cộng vào `input_tokens` (chi phí vẫn tính đúng 1,25x). Thêm cột khi bắt đầu dùng prompt caching.

- [ ] **Nút xuất giáo án ra Word** đặt trong trình soạn T1.10 (hàm `lessonPlan5512Docx`, `tutorLessonPlanDocx` đã có). Bạn mở thử phiếu bài tập bằng Word và Google Docs để xác nhận định dạng.
- [ ] **Làm lại bài:** chưa có, mỗi bài giao một lượt (giáo viên chấm câu viết và nói đã có ở T1.14).
- [ ] **Soạn câu hỏi bằng tay trên web:** API `POST /api/questions` đã có, chưa có form cho 11 dạng. Câu hỏi sẽ đến chủ yếu từ T1.9 và trình duyệt T1.10; lúc này dùng `pnpm --filter @cts/api seed-sample-questions -- --email <giáo viên>`.
- [ ] **Lưu thông tin chuyển khoản vào tài khoản giáo viên** (T4.2 chỉ lưu trên trình duyệt): cần khi gia sư dùng nhiều máy. Có thể thêm mã VietQR lên phiếu báo.

## Để sau (bạn đã chọn hoãn)

- [ ] **Khóa Claude API cho worker** (bạn chọn để sau, 15/12/2026; trong lúc đó dùng Claude giả lập `apps/worker/scripts/mock-claude.mjs`). Local: chép `apps/worker/.dev.vars.example` thành `.dev.vars` và điền `ANTHROPIC_API_KEY`. Production: `cd apps/worker && npx wrangler secret put ANTHROPIC_API_KEY`. Hạn mức mỗi ngày là `AI_DAILY_CAP_USD` trong `apps/worker/wrangler.jsonc` (mặc định 2 USD), sửa theo ngân sách của bạn.
- [ ] **Chạy job mẫu với Claude thật (tốn tiền, khoảng 0,01 USD/lần).** Trong cloud, job mẫu chỉ được chạy với Claude giả lập. Cách chạy: `pnpm dev`, đăng nhập admin hoặc giáo viên, rồi `POST /api/jobs/sample` với `{"grammarPoint":"present perfect","grade":8}` và xem `GET /api/jobs/<id>`; kiểm tra bảng `ai_usage` có đúng số token với Claude Console.
