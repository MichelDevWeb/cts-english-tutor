# CTS English Tutor

Nền tảng gia sư tiếng Anh lớp 1 đến 12: web cho giáo viên/admin, app Android/iOS cho học sinh.
Lõi: đọc PDF và tài liệu giấy (ảnh chụp, bản scan) để sinh giáo án CV 5512, công thức ngữ pháp,
tài liệu và bài tập; giáo viên duyệt trước khi giao cho học sinh.

Kế hoạch chi tiết: [docs/PLAN.md](docs/PLAN.md). Quy ước cho Claude Code: [CLAUDE.md](CLAUDE.md).

## Chạy local

Cần Node.js 22.12+ và pnpm 10. Không cần Docker: `wrangler dev` chạy D1, R2, Queues, Workflows ngay trên máy.

```bash
pnpm install
cp .env.example .env
pnpm db:migrate             # tạo bảng trong D1 local
pnpm dev                    # web :3000, api :8787, worker
pnpm --filter @cts/mobile start   # app mobile (Expo)
```

Triển khai: toàn bộ lên Cloudflare (xem docs/PLAN.md, mục "Triển khai lên Cloudflare").

Kiểm tra: `pnpm lint && pnpm typecheck && pnpm test`.
