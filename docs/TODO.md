# Việc còn tồn đọng (backlog)

Danh sách việc chưa làm hoặc làm dở, để xử lý sau (ví dụ bằng Claude Code CLI).
Mỗi mục ghi: việc gì, vì sao chưa làm, cách làm. Khi xong một mục, xoá nó trong cùng PR.

Cập nhật lần cuối: 2026-12-15, sau T0.6 và sắp xếp lại docs/.

## Cần chính bạn làm (cần tài khoản, thiết bị hoặc quyết định của bạn)

- [ ] **Đối chiếu tên Unit với sách in.** `packages/db/seed/series/global-success.json` đang `verified: false`: tên Unit lớp 1-12 được soạn từ trí nhớ, chưa kiểm tra. Sửa file, đổi `verified: true`, rồi chạy lại seed (local: `pnpm db:seed`; D1 thật: `pnpm --filter @cts/api db:seed:remote`, seed dùng `INSERT OR IGNORE` nên tên đã có sẽ không bị ghi đè: cần thêm bước UPDATE hoặc migration dữ liệu nếu sửa tên Unit đã nạp).
- [ ] **Đặt secret cho API trước lần deploy đầu.** `cd apps/api && npx wrangler secret put BETTER_AUTH_SECRET` (tạo bằng `openssl rand -base64 32`). Sửa `BETTER_AUTH_URL` và `TRUSTED_ORIGINS` trong `apps/api/wrangler.jsonc` theo domain thật.
- [ ] **Tạo tài khoản admin trên D1 thật.** `pnpm --filter @cts/api create-admin -- --email <email> --name "<tên>" --remote` (cần `npx wrangler login` trước). Mật khẩu chỉ được băm trên máy bạn.
- [ ] **Đăng nhập Google** (kế hoạch có, chưa làm): tạo OAuth client trên Google Cloud Console, rồi thêm `socialProviders.google` vào `apps/api/src/auth/auth.ts` với `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` qua `wrangler secret put`.
- [ ] **Nghiệm thu T0.5 trên thiết bị thật:** đăng nhập cùng một tài khoản trên web và Expo Go (Android thật, iOS thật hoặc giả lập). Môi trường cloud của Claude không có thiết bị; đã kiểm tra bản web của app ở khung 360x640 và đóng gói Android thành công. Cách chạy: `cd apps/api && npx wrangler dev --ip 0.0.0.0`, tạo `apps/mobile/.env` với `EXPO_PUBLIC_API_URL=http://<IP-máy-tính>:8787`, rồi `pnpm --filter @cts/mobile start` và quét QR bằng Expo Go. Nếu đăng nhập trên điện thoại bị từ chối vì origin, thêm origin mà Expo Go gửi (ví dụ `exp://<IP>:8081`) vào `TRUSTED_ORIGINS` trong `apps/api/wrangler.jsonc`.
- [ ] **Tạo queue trước lần deploy đầu của worker:** `npx wrangler queues create cts-ai-jobs` (cần `wrangler login`). Workflow `cts-ai-job` được tạo khi `pnpm --filter @cts/worker deploy`.
- [ ] **T1.1 cần bộ trang mẫu của bạn:** 20 đến 30 trang (PDF có chữ, PDF scan, ảnh chụp điện thoại, bảng, chữ viết tay, đề cũ) kèm bản chép đúng, đặt trong `eval/data/` (không đưa lên git).

## Kỹ thuật, có thể giao cho Claude

- [ ] **Deploy API và web lên Cloudflare** (`pnpm --filter @cts/api deploy`, `pnpm --filter @cts/web deploy`). Chưa deploy vì chưa có secret và chưa chọn domain.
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
- [ ] **Hiển thị trạng thái job trên web** (danh sách job, nút tạo job mẫu): API đã có `/api/jobs`, client có `createSampleJob/listJobs/getJob`, chưa có màn hình. Làm cùng màn hình tài liệu ở T1.2.
- [ ] **Ghi giá cache-write riêng trong `ai_usage`:** bảng chưa có cột này, đang cộng vào `input_tokens` (chi phí vẫn tính đúng 1,25x). Thêm cột khi bắt đầu dùng prompt caching.

## Để sau (bạn đã chọn hoãn)

- [ ] **Khóa Claude API cho worker** (bạn chọn để sau, 15/12/2026; trong lúc đó dùng Claude giả lập `apps/worker/scripts/mock-claude.mjs`). Local: chép `apps/worker/.dev.vars.example` thành `.dev.vars` và điền `ANTHROPIC_API_KEY`. Production: `cd apps/worker && npx wrangler secret put ANTHROPIC_API_KEY`. Hạn mức mỗi ngày là `AI_DAILY_CAP_USD` trong `apps/worker/wrangler.jsonc` (mặc định 2 USD), sửa theo ngân sách của bạn.
- [ ] **Chạy job mẫu với Claude thật (tốn tiền, khoảng 0,01 USD/lần).** Trong cloud, job mẫu chỉ được chạy với Claude giả lập. Cách chạy: `pnpm dev`, đăng nhập admin hoặc giáo viên, rồi `POST /api/jobs/sample` với `{"grammarPoint":"present perfect","grade":8}` và xem `GET /api/jobs/<id>`; kiểm tra bảng `ai_usage` có đúng số token với Claude Console.
