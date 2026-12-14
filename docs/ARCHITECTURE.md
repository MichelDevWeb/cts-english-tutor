# Kiến trúc hiện tại

Những gì đã xây và đang chạy, tính đến hết giai đoạn 0 (14/12/2026). Kiến trúc dự kiến cho các giai đoạn sau nằm trong `PLAN.md`.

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

| Thư mục           | Vai trò                                                                                                                            | Chạy ở đâu          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `apps/web`        | Trang giáo viên, admin, học sinh. Server component gọi API qua `serverApi`, kiểm tra vai trò rồi chuyển trang.                     | Workers (OpenNext)  |
| `apps/mobile`     | App học sinh. Expo Router, `Stack.Protected` chọn giữa màn đăng nhập và 4 tab (Hôm nay, Bài tập, Ôn tập, Tôi). Nút tối thiểu 56dp. | Thiết bị            |
| `apps/api`        | Mọi route dưới `/api`. Xác thực, phân quyền, ghi dữ liệu, tạo job AI.                                                              | Worker `cts-api`    |
| `apps/worker`     | Nhận hàng đợi, chạy mỗi job thành một instance Workflow. Logic các bước ở `src/runner.ts`.                                         | Worker `cts-worker` |
| `packages/shared` | Zod schema, kiểu, API client có kiểu, chuỗi giao diện vi/en.                                                                       | Dùng chung          |
| `packages/db`     | Drizzle schema (33 bảng), migration, seed chương trình học.                                                                        | Dùng chung          |
| `packages/ai`     | `callClaude`, cấu hình model và giá, hạn mức ngày, prompt có phiên bản, pipeline.                                                  | Dùng chung (worker) |

## API

| Route                                                              | Ai được gọi      | Ghi chú                                                                                                               |
| ------------------------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`, `GET /api/meta/roles`                           | Mọi người        |                                                                                                                       |
| `GET, POST /api/auth/*`                                            | Mọi người        | Better Auth: đăng nhập email (giáo viên, admin) hoặc username (học sinh), đăng xuất, phiên. Đăng ký công khai bị tắt. |
| `GET /api/me`                                                      | Đã đăng nhập     |                                                                                                                       |
| `POST /api/admin/teachers`                                         | Admin            | Tạo giáo viên                                                                                                         |
| `GET, POST /api/teacher/students`, `GET /api/teacher/students/:id` | Giáo viên        | Chỉ học sinh của mình; của người khác trả 404                                                                         |
| `POST /api/teacher/invites`                                        | Giáo viên        | Mã mời cho học sinh tự tạo tài khoản                                                                                  |
| `POST /api/invites/redeem`                                         | Mọi người        | Đổi mã mời lấy tài khoản học sinh                                                                                     |
| `GET /api/content/:id`                                             | Đã đăng nhập     | Học sinh chỉ thấy nội dung `approved` của giáo viên mình                                                              |
| `POST /api/jobs/sample`, `GET /api/jobs`, `GET /api/jobs/:id`      | Giáo viên, admin | Job AI; giáo viên chỉ thấy job của mình                                                                               |

Mỗi route kiểm tra đầu vào bằng Zod (`packages/shared`) và có test quyền truy cập trong `apps/api/src/access.test.ts`.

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

Thêm loại job mới: thêm vào `AI_JOB_TYPES` (cần migration), viết prompt `packages/ai/prompts/<name>.v1.ts` và pipeline, thêm một `case` trong `apps/worker/src/runner.ts`.

## Tài nguyên Cloudflare

| Tài nguyên            | Tên                                                                      | Trạng thái                                                                |
| --------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| D1                    | `cts-english-tutor-db` (id `96c60864-3360-4203-8e75-ba753b2888f6`, APAC) | Đã tạo; migration 0000 đến 0003 và seed đã áp dụng (bảng `d1_migrations`) |
| Worker                | `cts-api`                                                                | Chưa deploy                                                               |
| Worker + Workflow     | `cts-worker`, workflow `cts-ai-job`                                      | Chưa deploy                                                               |
| Queue                 | `cts-ai-jobs`                                                            | Chưa tạo                                                                  |
| R2, Vectorize, Images |                                                                          | Thêm ở giai đoạn 1                                                        |

Secret: `BETTER_AUTH_SECRET` (api), `ANTHROPIC_API_KEY` (worker). Biến: `BETTER_AUTH_URL`, `TRUSTED_ORIGINS` (api), `AI_DAILY_CAP_USD` (worker, mặc định 2).

## Chạy local

`pnpm dev` chạy web (cổng 3000) và một `wrangler dev` chứa cả API lẫn worker (cổng 8787), để queue và D1 local dùng chung. Không có khóa Claude thật thì chạy `node apps/worker/scripts/mock-claude.mjs` và đặt `ANTHROPIC_BASE_URL=http://localhost:9999` trong `apps/worker/.dev.vars`.
