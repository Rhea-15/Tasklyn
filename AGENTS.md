# Tasklyn

Full-stack collaborative issue tracker built with React 19, Vite 8, Tailwind CSS v4, Express.js, TypeScript, Prisma, and PostgreSQL.

## Commands
- **Frontend dev:** `npm run dev` (Vite on port `8443`)
- **Frontend build:** `npm run build`
- **Frontend typecheck:** `npx tsc --noEmit`
- **Frontend format:** `npm run format`
- **Backend dev:** `cd backend && npm run dev` (Express on port `4000`)
- **Backend build:** `cd backend && npm run build`
- **Backend test:** `cd backend && npm test` (Vitest + Supertest)
- **Prisma generate:** `cd backend && npx prisma generate`
- **Prisma migrate:** `cd backend && npx prisma migrate dev`
- **Prisma seed:** `cd backend && npm run prisma:seed`

## Project Structure
- `src/main.tsx` — React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into `#root`
- `src/App.tsx` — Main application shell and view routing
- `src/index.css` — Global CSS entrypoint, Tailwind CSS v4 import, and design tokens
- `src/api/` — Typed REST API client (`client.ts` + domain modules)
- `src/hooks/` — Data and auth hooks (`useAuth.ts`)
- `src/components/` — Supplemental UI components (`AuthScreen.tsx`)
- `src/types/` — Shared API TypeScript contracts (`api.ts`)
- `vite.config.ts` — Standard Vite 8 config with React, Tailwind CSS v4, and `@` alias for `src/`
- `backend/src/config/` — Zod env validation (`env.ts`) & Prisma client (`database.ts`)
- `backend/src/middleware/` — `authenticate.ts`, `authorize.ts`, `validate.ts`, `error-handler.ts`
- `backend/src/services/` — `workflow.service.ts`, `issue.service.ts`, `audit.service.ts`, `notification.service.ts`
- `backend/src/modules/<domain>/` — `<domain>.schema.ts`, `<domain>.controller.ts`, `<domain>.routes.ts`
- `backend/prisma/` — `schema.prisma`, `seed.ts`
- `backend/tests/` — Vitest unit & Supertest integration tests

## Styling & Frontend Code Quality
- Uses **Tailwind CSS v4** (`@tailwindcss/vite`). Put global element styles inside `@layer base { ... }` in `src/index.css` so utility classes continue to apply.
- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings.
- Ensure JSX tags are closed and braces are balanced.

## Non-Negotiables
1. **Never bypass `issue.service.ts` or `workflow.service.ts`:** All issue mutations and status transitions must run inside `prisma.$transaction` with atomic `IssueHistory` logging.
2. **Server-side authorization:** Every project/issue/filter request must verify JWT identity, `ProjectMember` membership, and `OWNER` role where required.
3. **No `localStorage` for domain state:** All projects, issues, comments, history, notifications, and saved filters must persist in PostgreSQL.
4. **Preserve Tasklyn UI:** Keep the existing soft-glassmorphism aesthetic, tokens (`src/index.css`), and responsive layout.

## Off-Limits / Sensitive Files
- `backend/.env` (never commit; use `backend/.env.example` as template)
- `backend/src/middleware/authenticate.ts` & `backend/src/middleware/authorize.ts` (modify only with explicit security review)
- `backend/src/config/env.ts` (secrets & CORS origin validation)
