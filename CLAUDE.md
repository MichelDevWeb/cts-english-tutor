# CTS English Tutor

English tutoring platform for Vietnamese students, grades 1-12 (GDPT 2018 curriculum).
Teachers/admins use the web app; students use the Expo mobile app (and the web).
Core feature: turn PDFs and scanned paper documents into lesson plans (giáo án, CV 5512),
grammar sheets, study materials and exercises, always reviewed by a teacher before students see them.
The full plan lives in docs/PLAN.md. Read it before starting a task.
Open items that were skipped or need the owner are in docs/TODO.md: check it, and update it in the same PR when you finish or add one.

## Current phase

Phase 0 (foundation). T0.1 (monorepo), T0.2 (database, Cloudflare D1), T0.3 (curriculum seed data), T0.4 (auth) and T0.5 (app shells) are done; next is T0.6 (Queues + Workflows).
Do not build features from later phases.

## Repo layout

- apps/web Next.js App Router (teacher, admin, student web)
- apps/mobile Expo (student app, teacher document scanner). See apps/mobile/AGENTS.md for Expo rules.
- apps/api Hono on Cloudflare Workers
- apps/worker Cloudflare Workflows + Queues for all AI and document jobs (BullMQ code is replaced in T0.6)
- packages/shared Zod schemas, types, scoring logic shared by web, mobile, api
- packages/db Drizzle schema for Cloudflare D1 (SQLite), migrations, seed data (curriculum JSON)
- packages/ai Claude client wrapper, model config, versioned prompts, pipelines
- eval/ OCR and generation evaluation scripts; eval/data/ is private and gitignored

Workspace packages export TypeScript source directly (no build step); Next.js lists them in transpilePackages.

## Commands

- pnpm install
- No Docker needed: `wrangler dev` runs D1, R2, Queues and Workflows locally
- pnpm db:migrate apply migrations to the local D1 (`--remote` variant: pnpm --filter @cts/api db:migrate:remote)
- pnpm db:seed load curriculum seed (packages/db/seed/*.json) into the local D1; add a textbook series by adding a JSON file in packages/db/seed/series
- pnpm --filter @cts/api create-admin -- --email <email> --name <name> [--remote] create an admin (public sign-up is disabled); copy apps/api/.dev.vars.example to .dev.vars first
- pnpm db:generate create a migration after changing packages/db/src/schema (never edit an applied migration)
- pnpm dev run web (3000), api (8787), worker
- pnpm --filter @cts/web preview / deploy OpenNext build for Cloudflare Workers
- pnpm --filter @cts/mobile start (set EXPO_PUBLIC_API_URL in apps/mobile/.env to your LAN IP for a real phone)
- Web proxies /api/* to the API (next.config.ts rewrites, API_URL), so cookies are first-party; mobile calls the API directly with the Better Auth Expo client
- API client and UI text shared by web and mobile: packages/shared/src/api-client.ts, packages/shared/src/i18n
- pnpm test Vitest, all packages
- pnpm typecheck && pnpm lint
- pnpm format
- pnpm eval:ocr / pnpm eval:gen (added later; spends real API money, ask before running)

## Rules

- TypeScript strict. No `any` without a comment explaining why. TypeScript stays on ~6.0 until typescript-eslint supports 7.
- Every API route validates input with Zod (schemas in packages/shared) and checks role + ownership (owner_id) with requireUser/requireRole from apps/api/src/middleware.ts. Return 404, not 403, for another user's records. Add an access-control test for every new route (apps/api/src/access.test.ts).
- Auth is Better Auth (apps/api/src/auth). Passwords use PBKDF2 via Web Crypto (password.ts) to stay inside the Workers CPU limit; do not switch back to the default scrypt.
- Students must never receive content whose status is not `approved`.
- AI calls only through packages/ai: it logs ai_usage, enforces daily cost caps, handles retries.
- Long AI work runs in apps/worker as Cloudflare Workflows, never inside an API request.
- Model: `claude-opus-5-5` by default. Set `output_config.effort` explicitly (default is medium; use high for lesson plans and tests). Thinking cannot be disabled on this model; do not send budget_tokens.
- Use structured outputs (`output_config.format`) with JSON Schema generated from Zod. No assistant prefill. No forced tool_choice (`any`/`tool` returns 400).
- Always check `stop_reason` (including `refusal`) before reading content. Stream long requests.
- Prompts live in packages/ai/prompts/<name>.v<N>.ts. Never edit a released prompt in place; add a new version and record prompt_ref.
- Every generated item stores source references (document id + page) for teacher verification.
- Vietnamese UI text lives in i18n files (vi default, en secondary). Explanations for students are in Vietnamese.
- Never commit student data, API keys, or textbook scans. Secrets via .env (see .env.example).
- Mobile: add native packages with `npx expo install` (in this cloud sandbox api.expo.dev is blocked: prefix EXPO_OFFLINE=1), not pnpm add. UI must work for grade-1 children: large tap targets (>= 48dp), minimal text.

## Deployment target

Everything ships to Cloudflare: web (OpenNext on Workers), api and worker (Workers, Queues, Workflows), D1 (SQLite), Vectorize, R2.
Design for the free plan first: 10 ms CPU per request, D1 100k rows written/day, Vectorize 5M stored dimensions (768-dim embeddings).
Code for apps/web, apps/api, apps/worker must run on the Workers runtime: no native modules (sharp, canvas), no filesystem,
no Node.js middleware in Next.js. Use Cloudflare Images / Containers for work that needs native code. See docs/PLAN.md, "Triển khai lên Cloudflare".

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
