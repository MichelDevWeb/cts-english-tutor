# CTS English Tutor

English tutoring platform for Vietnamese students, grades 1-12 (GDPT 2018 curriculum).
Teachers/admins use the web app; students use the Expo mobile app (and the web).
Core feature: turn PDFs and scanned paper documents into lesson plans (giáo án, CV 5512),
grammar sheets, study materials and exercises, always reviewed by a teacher before students see them.
Start with docs/README.md (index of all project docs). The full plan is docs/PLAN.md: read the task there before starting.
What is actually built: docs/ARCHITECTURE.md. Past decisions: docs/DECISIONS.md. Task status per phase: docs/phases/.
Open items that were skipped or need the owner are in docs/TODO.md.
In the same PR as each task, update docs/phases/phase-N.md, docs/TODO.md, and DECISIONS.md / ARCHITECTURE.md when they change.

## Current phase

Phase 0 (foundation) is done: T0.1 (monorepo), T0.2 (database, Cloudflare D1), T0.3 (curriculum seed data), T0.4 (auth), T0.5 (app shells), T0.6 (Queues + Workflows, Claude wrapper).
Phase 1 is in progress (docs/phases/phase-1.md). T1.2 (upload + library), T1.7 (content schemas, packages/shared/src/content) and T1.12 (question bank, sets, assignments; push notifications still missing) and T1.13 (exercise player, shared grading in packages/shared/src/grading.ts) and T1.14 (results, teacher grading of open answers) are done; T1.11 export is done for worksheets (apps/web/src/lib/export, lesson-plan export button waits for T1.10). T1.3 extraction code is done against the mock (job `extract`, apps/worker/src/extract.ts, OcrProvider in packages/ai/src/ocr.ts); its acceptance numbers wait for T1.1 sample pages and the Claude API key. Left in phase 1: T1.1 (OCR test set, owner's sample pages), T1.4 (needs Expo dev build + phone), T1.5 onward; T1.15 needs Cloudflare/EAS accounts.
The Claude API key is deferred by the owner: develop and test AI jobs against the mock (apps/worker/scripts/mock-claude.mjs).
T4.1 (timetable, exams, tuition: packages/shared/src/schedule.ts, docs/phases/phase-4.md) and T4.2 (tuition payments and notices: packages/shared/src/tuition.ts) were built early at the owner's request.
Do not build other features from later phases unless the owner asks.

## Repo layout

- apps/web Next.js App Router (teacher, admin, student web)
- apps/mobile Expo (student app, teacher document scanner). See apps/mobile/AGENTS.md for Expo rules.
- apps/api Hono on Cloudflare Workers
- apps/worker Cloudflare Worker: consumes the cts-ai-jobs queue and runs each ai_jobs row as an AiJobWorkflow instance (src/runner.ts holds the steps)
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
- pnpm dev run web (3000) and api + worker in one `wrangler dev` (8787), so the local queue reaches the worker; copy apps/worker/.dev.vars.example to .dev.vars (ANTHROPIC_BASE_URL can point at a local mock)
- pnpm --filter @cts/web preview / deploy OpenNext build for Cloudflare Workers
- pnpm --filter @cts/mobile start (set EXPO_PUBLIC_API_URL in apps/mobile/.env to your LAN IP for a real phone)
- Test APK for a real phone: GitHub Actions workflow "Android test APK" (EXPO_PUBLIC_TEST_BUILD=1: calls the API on Cloudflare, another address can be typed on the sign-in screen, plain http allowed). `pnpm phone-test` prepares the local database, test accounts and exercises, runs the API on the Wi-Fi network and prints what to type on the phone
- `pnpm deploy:cloud` puts the API on Cloudflare (sign-in, R2, queue, remote migrations, secret, deploy, first test accounts); run it on the owner's machine, only when the owner asks. Without the owner's machine: GitHub Actions workflow "Deploy API" (started by hand, main only) updates the running API. Do not use a plain `wrangler deploy` for the API: its vars are the local ones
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
- AI calls only through packages/ai `callClaude`: it checks the daily cap (AI_DAILY_CAP_USD, day starts 00:00 Vietnam time), logs ai_usage, checks stop_reason. Retries come from the SDK and the Workflow step (3 retries, exponential).
- A new job type: add it to AI_JOB_TYPES (migration), a prompt + pipeline in packages/ai, and a case in apps/worker/src/runner.ts. The API only inserts the ai_jobs row and enqueues { jobId }.
- Long AI work runs in apps/worker as Cloudflare Workflows, never inside an API request.
- Model: `claude-opus-5-5` by default. Set `output_config.effort` explicitly (default is medium; use high for lesson plans and tests). Thinking cannot be disabled on this model; do not send budget_tokens. Server-side fallbacks are on (`fallbacks: "default"`); cost is priced by `response.model`.
- Use structured outputs (`output_config.format`) with JSON Schema generated from Zod. No assistant prefill. No forced tool_choice (`any`/`tool` returns 400).
- Always check `stop_reason` (including `refusal`) before reading content. Stream long requests.
- Prompts live in packages/ai/prompts/<name>.v<N>.ts. Never edit a released prompt in place; add a new version and record prompt_ref.
- Every generated item stores source references (document id + page) for teacher verification.
- Web UI: reuse apps/web/src/components and the tokens in globals.css (docs/DESIGN.md); preview everything at /ui-kit (dev only).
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
