# Việc còn tồn đọng (backlog)

Danh sách việc chưa làm hoặc làm dở, để xử lý sau (ví dụ bằng Claude Code CLI).
Mỗi mục ghi: việc gì, vì sao chưa làm, cách làm. Khi xong một mục, xoá nó trong cùng PR.

Cập nhật lần cuối: 2026-12-14, sau T0.4.

## Cần chính bạn làm (cần tài khoản, thiết bị hoặc quyết định của bạn)

- [ ] **Đối chiếu tên Unit với sách in.** `packages/db/seed/series/global-success.json` đang `verified: false`: tên Unit lớp 1-12 được soạn từ trí nhớ, chưa kiểm tra. Sửa file, đổi `verified: true`, rồi chạy lại seed (local: `pnpm db:seed`; D1 thật: `pnpm --filter @cts/api db:seed:remote`, seed dùng `INSERT OR IGNORE` nên tên đã có sẽ không bị ghi đè: cần thêm bước UPDATE hoặc migration dữ liệu nếu sửa tên Unit đã nạp).
- [ ] **Đặt secret cho API trước lần deploy đầu.** `cd apps/api && npx wrangler secret put BETTER_AUTH_SECRET` (tạo bằng `openssl rand -base64 32`). Sửa `BETTER_AUTH_URL` và `TRUSTED_ORIGINS` trong `apps/api/wrangler.jsonc` theo domain thật.
- [ ] **Tạo tài khoản admin trên D1 thật.** `pnpm --filter @cts/api create-admin -- --email <email> --name "<tên>" --remote` (cần `npx wrangler login` trước). Mật khẩu chỉ được băm trên máy bạn.
- [ ] **Đăng nhập Google** (kế hoạch có, chưa làm): tạo OAuth client trên Google Cloud Console, rồi thêm `socialProviders.google` vào `apps/api/src/auth/auth.ts` với `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` qua `wrangler secret put`.
- [ ] **Nghiệm thu T0.5 trên thiết bị thật:** đăng nhập cùng một tài khoản trên web và Expo Go (Android thật, iOS thật hoặc giả lập). Môi trường cloud của Claude không có thiết bị.
- [ ] **Khóa Claude API** cho T0.6: `ant auth login` trên máy, hoặc `npx wrangler secret put ANTHROPIC_API_KEY` cho worker.

## Kỹ thuật, có thể giao cho Claude

- [ ] **Deploy API và web lên Cloudflare** (`pnpm --filter @cts/api deploy`, `pnpm --filter @cts/web deploy`). Chưa deploy vì chưa có secret và chưa chọn domain.
- [ ] **Xoá các nhánh đã merge trên GitHub** (`t0.2-database`, `cloudflare-target`, `t0.3-curriculum-seed`, `d1-remote-db`, `t0.4-auth`, ...). Phiên cloud không có quyền xoá nhánh.
- [ ] **Rate limit đăng nhập dùng chung giữa các isolate.** Better Auth đang giới hạn tần suất trong bộ nhớ, mỗi isolate Workers một bộ đếm riêng. Khi có người dùng thật: chuyển sang lưu ở D1 (`rateLimit.storage: "database"`) hoặc Cloudflare Rate Limiting.
- [ ] **Đổi mật khẩu học sinh / đặt lại mật khẩu.** Giáo viên chưa có route đặt lại mật khẩu cho học sinh của mình; học sinh không có email nên không dùng được "quên mật khẩu".
- [ ] **Seed sinh SQL thủ công cho D1 thật.** Lần nạp đầu lên D1 thật được làm qua Cloudflare connector bằng câu lệnh gọn (JSON + `json_each`) vì file `seed.sql` 278 KB quá lớn để gửi qua connector. Khi chạy từ máy có wrangler, dùng `db:seed:remote` như thường.
- [ ] **T0.6:** thay BullMQ trong `apps/worker` bằng Cloudflare Queues + Workflows (xem docs/PLAN.md).
