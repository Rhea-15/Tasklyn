# Tasklyn — Phases & Progress Log

## Phase 1: Inspect & Plan — Completed
- Inspected existing React 19 + Vite 8 + Tailwind v4 frontend (`src/App.tsx`, `src/tasklyn.ts`, `src/tasklyn-dashboard.tsx`, `src/tasklyn-issues.tsx`, `src/tasklyn-ui.tsx`).
- Identified all prototype-only state (`localStorage`, `seed()`, client-side `setMe`, `advance()`, `matches()`, `IssueHistory`).
- Created core project documentation: `AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `DESIGN.md`, `PROGRESS.md`.

## Phase 2: Backend Foundation — Completed
- Created modular `backend/` with Express, TypeScript, Prisma (`prisma/schema.prisma`), Zod (`src/config/env.ts`, `src/middleware/validate.ts`), Helmet, CORS, rate limiting, and centralized error handling (`src/middleware/error-handler.ts`).

## Phase 3: Authentication & Authorization — Completed
- Implemented `/api/auth` (`register`, `login`, `logout`, `me`) using `bcrypt` + `HttpOnly` JWT cookies.
- Implemented `authenticate` and `requireProjectMember` (`OWNER` / `MEMBER`) middleware.

## Phase 4: Projects, Members, Labels & Issues — Completed
- Implemented `projects`, `members` (with last-owner protection & issue unassignment on removal), `labels`, `issues` (atomic `nextIssueNumber` IDs, server-side filtering, search, and pagination), and live PostgreSQL dashboard aggregations.

## Phase 5: Workflow Engine & Audit History — Completed
- Implemented `workflow.service.ts` enforcing `OPEN -> IN_PROGRESS -> IN_REVIEW -> CLOSED -> OPEN` and rejecting invalid transitions with HTTP 400.
- Implemented centralized `issue.service.ts` + `audit.service.ts` recording atomic `IssueHistory` entries inside `prisma.$transaction`.

## Phase 6: Comments, Mentions, Notifications & Saved Filters — Completed
- Implemented `comments` with `@[Name]` mention parsing and transactional in-app `Notification` creation, plus `notifications` and user-scoped `saved-filters` APIs.

## Phase 7: Frontend Integration — Completed
- Built typed `src/api/*` client modules, `src/hooks/useAuth.ts`, and `src/components/AuthScreen.tsx`.
- Replaced `localStorage` and prototype state in `src/App.tsx`, `src/tasklyn-dashboard.tsx`, and `src/tasklyn-issues.tsx` while preserving the Tasklyn soft-glassmorphism UI.
- Verified `npx tsc --noEmit` and `npm run build` succeed cleanly.

## Phase 8: Migrations, Seed, Tests & Documentation — Completed
- Applied Prisma migrations (`20261221141940_init`, `20261226000000_add_user_role`) and idempotent `backend/prisma/seed.ts` against PostgreSQL.
- Verified `8/8` automated tests passing (`backend/tests/workflow.unit.test.ts` + `backend/tests/tasklyn.test.ts`).

## Phase 9: Production Hardening, Settings, Join Flows & AWS Stack — Completed
- Added `PATCH /api/auth/me`, `DELETE /api/projects/:projectId`, `POST /api/projects/join` (join by Project ID), `UserRole` (`MEMBER`/`ADMIN`) on registration, and [SettingsView.tsx](file:///f:/Tasklyn/src/components/SettingsView.tsx) (profile, inline project details, labels, danger zone).
- Added optimistic concurrency (`expectedUpdatedAt`) on issue updates, compression, global + auth rate limiting, `/api/health` + `/api/ready` probes, and `trust proxy`.
- Built and verified the multi-container AWS/Docker stack (`docker-compose.aws.yml`, `Caddyfile`, `nginx.conf`, `Dockerfile.frontend`, `backend/Dockerfile` with `migrator` + lean `runner` stages, and `DEPLOY_AWS.md`).

## Phase 10: Live AWS EC2 Deployment — Completed
- Launched Ubuntu 26.04 `t3.micro` EC2 instance (`13.127.30.162`) with `20 GiB gp3` storage, `2 GiB` swap, and DuckDNS domain (`tasklyn.duckdns.org`).
- Pushed `tasklyn-api`, `tasklyn-migrator`, and `tasklyn-web` images to GHCR (`ghcr.io/rhea-15/*`).
- Deployed full Docker Compose stack (`postgres`, `migrate`, `api`, `web`, `caddy`) on EC2, applied migrations, seeded demo accounts, and verified live HTTPS at `https://tasklyn.duckdns.org`.
