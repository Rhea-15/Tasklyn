# Tasklyn — Full-Stack Issue Tracker

Tasklyn is a collaborative, full-stack issue-tracking web application built for small software development teams. It pairs a soft-glassmorphism React + Tailwind CSS v4 frontend with a modular Node.js, Express, TypeScript, Prisma, and PostgreSQL backend featuring strict server-enforced workflows, atomic audit history, `@mentions`, in-app notifications, and persistent saved filters.

---

## Live Demo

- **Live App:** `[PLACEHOLDER: Add deployed frontend URL here, e.g. https://tasklyn.vercel.app]`
- **API Health Check:** `[PLACEHOLDER: Add deployed backend URL here, e.g. https://tasklyn-api.onrender.com/api/health]`

---

## Technology Stack
- **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4
- **Backend:** Node.js, Express.js, TypeScript, Zod
- **Database & ORM:** PostgreSQL, Prisma ORM
- **Auth & Security:** `bcrypt`, `jsonwebtoken` (`HttpOnly` cookie JWT), `helmet`, `cors`, `express-rate-limit`
- **Testing:** Vitest + Supertest

---

## Architecture & Folder Structure
```text
Tasklyn/
├── AGENTS.md                 # Agent rules, commands, non-negotiables
├── PRD.md                    # Product requirements & acceptance criteria
├── ARCHITECTURE.md           # System architecture & boundaries
├── SCHEMA.md                 # Database schema & REST API reference
├── DESIGN.md                 # Design system tokens & UI patterns
├── PROGRESS.md               # Phase progress log
├── DEPLOY_AWS.md             # AWS Free Plan Docker Compose deployment guide
├── docker-compose.aws.yml    # Production Compose stack (Postgres, Migrator, API, Nginx, Caddy)
├── Dockerfile.frontend       # Multi-stage Vite + Nginx frontend image
├── nginx.conf                # Nginx SPA + /api reverse proxy config
├── Caddyfile                 # Caddy automatic HTTPS reverse proxy
├── src/                      # React frontend
│   ├── api/                  # Typed REST API client & domain modules
│   ├── components/           # AuthScreen, SettingsView
│   ├── hooks/                # useAuth
│   ├── types/                # API TypeScript contracts
│   ├── App.tsx               # Main application shell & view routing
│   ├── tasklyn.ts            # Formatters, constants & enum mappers
│   ├── tasklyn-dashboard.tsx # Project dashboard & distribution chart
│   ├── tasklyn-issues.tsx    # Issue list, form, detail, comments & history
│   └── tasklyn-ui.tsx        # UI primitives & safe Markdown renderer
└── backend/
    ├── prisma/
    │   ├── schema.prisma     # PostgreSQL relational schema
    │   └── seed.ts           # Idempotent demo seed script
    ├── src/
    │   ├── config/           # Env validation (Zod) & Prisma client
    │   ├── middleware/       # authenticate, authorize, validate, error-handler
    │   ├── services/         # workflow, issue, audit, notification services
    │   ├── modules/          # auth, projects, members, labels, issues, comments, history, notifications, saved-filters
    │   ├── routes/           # Root /api router
    │   ├── utils/            # AppError, asyncHandler, auth cookie helpers
    │   ├── app.ts            # Express app factory
    │   └── server.ts         # HTTP server entrypoint
    ├── tests/                # Vitest + Supertest integration & unit tests
    ├── .env.example
    └── package.json
```

---

## How to Set Up and Run the Project

### Prerequisites
- **Node.js** 20+ (tested on v24.14.0)
- **PostgreSQL** 14+ (local instance, Docker, Neon, or Supabase PostgreSQL)

### 1. Environment Setup
1. Copy `backend/.env.example` to `backend/.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Generate a random `JWT_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Update `DATABASE_URL` (and `TEST_DATABASE_URL` for tests) and paste your `JWT_SECRET` in `backend/.env`.

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | — |
| `TEST_DATABASE_URL` | Isolated PostgreSQL DB for Vitest | — |
| `JWT_SECRET` | Secret key (min 16 chars) for signing JWTs | — |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `PORT` | Backend API port | `4000` |
| `NODE_ENV` | `development` \| `test` \| `production` | `development` |
| `FRONTEND_URL` | Allowed CORS origin(s) | `http://localhost:8443` |
| `COOKIE_NAME` | Name of the HttpOnly auth cookie | `tasklyn_token` |

### 2. Database & Backend Setup
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
The API runs on `http://localhost:4000` (`GET /api/health`).

### 3. Frontend Setup
From the repository root:
```bash
npm install
npm run dev
```
The frontend runs on `http://localhost:8443` and communicates with `http://localhost:4000/api` (configurable via `VITE_API_URL`).

To build for production:
```bash
npm run build
```

### 4. Demo Account Credentials
The idempotent seed script (`backend/prisma/seed.ts`) creates two projects (`PP` - Paperpillar, `DS` - Design System) and demo accounts (all with password `TasklynDemo123!`):
- **Project Owner:** `owner@tasklyn.demo` / `TasklynDemo123!`
- **Project Member:** `member@tasklyn.demo` / `TasklynDemo123!`

### 5. Automated Testing
Run the Vitest unit and Supertest integration tests:
```bash
cd backend
npm test
```

---

## Data Model & Main Design Decisions

### Relational Data Model (`backend/prisma/schema.prisma`)
- **`User`**: `id`, `name`, `email` (unique), `passwordHash`, timestamps.
- **`Project`**: `id`, `name`, `identifier` (unique 2–6 char key), `description`, `ownerId`, `nextIssueNumber`.
- **`ProjectMember`**: join table with `role` (`OWNER` | `MEMBER`) and unique `(projectId, userId)` constraint.
- **`Issue`**: `id`, `projectId`, `identifier` (unique per project, e.g. `PP-1`), `title`, `description` (Markdown), `descriptionImages`, `type` (`BUG` | `TASK`), `status` (`OPEN` | `IN_PROGRESS` | `IN_REVIEW` | `CLOSED`), `priority` (`LOW` | `MEDIUM` | `HIGH` | `URGENT`), `assigneeId`, `createdById`, `dueDate`.
- **`Label` & `IssueLabel`**: project-scoped labels with a many-to-many join table.
- **`Comment`**: issue comments with `authorId` and `deletedAt` soft-deletion support.
- **`IssueHistory`**: immutable audit records (`issueId`, `actorId`, `field`, `oldValue`, `newValue`, `createdAt`).
- **`Notification`**: in-app notifications (`recipientId`, `actorId`, `issueId`, `commentId`, `type`, `message`, `isRead`) with duplicate prevention.
- **`SavedFilter`**: user- and project-scoped persistent filter JSON.

### Key Design Decisions
1. **Strict Workflow Service (`workflow.service.ts`):** Only `OPEN → IN_PROGRESS`, `IN_PROGRESS → IN_REVIEW`, `IN_REVIEW → CLOSED`, and `CLOSED → OPEN` are permitted. Direct `status` updates on `PATCH /issues/:issueId` are rejected by Zod `.strict()`, and transitions use an optimistic concurrency guard (`updateMany` matching current status) inside `prisma.$transaction`.
2. **Centralized Transactional Audit Trail (`issue.service.ts` + `audit.service.ts`):** All issue mutations go through `issue.service.ts` inside `prisma.$transaction`, diffing previous and new values so `IssueHistory` records are always atomic with the update and zero partial history is left on failure.
3. **Concurrency-Safe Issue Identifiers:** `Project.nextIssueNumber` is incremented atomically inside the creation transaction to guarantee unique `PP-1`, `PP-2`, ... identifiers under concurrent requests.
4. **Server-Side Authorization (`authenticate.ts` + `authorize.ts`):** `HttpOnly` JWT cookies authenticate requests, and `requireProjectMember()` / `requireProjectMember('OWNER')` enforce project isolation, role boundaries, and last-owner protection on every route.
5. **No `localStorage` for Domain State:** All prototype `localStorage` persistence was replaced with typed REST API calls (`src/api/*`) backed by PostgreSQL.

---

## Status: Finished, Pending, & Future Improvements

### What Is Finished
- User registration (with `Member` / `Admin` account role selection), login, logout, profile editing (`PATCH /api/auth/me`), and session persistence with `bcrypt` + `HttpOnly` JWT cookies.
- Project CRUD, joining existing projects by Project ID (`POST /api/projects/join`), project member management (owner-only), last-owner protection, project deletion, and project-scoped labels.
- Issue CRUD with atomic identifiers, Markdown descriptions, due dates, assignments, and server-side search, multi-filter, and pagination.
- Strict server-enforced workflow transitions and atomic, chronological `IssueHistory` audit logging.
- Comments with `@[Name]` member mention autocomplete, transactional in-app notifications, and user-scoped saved filters.
- Live PostgreSQL dashboard aggregations and responsive Tasklyn soft-glassmorphism UI.
- Workflow unit tests (`backend/tests/workflow.unit.test.ts`), Supertest + PostgreSQL integration suite (`backend/tests/tasklyn.test.ts`), `.env.example`, Docker/AWS deployment stack (`DEPLOY_AWS.md`, `docker-compose.aws.yml`), and core architecture/schema docs.

### What Isn't Finished / Known Limitations
- **Local PostgreSQL execution:** Migrations (`prisma migrate dev`), seeding (`prisma:seed`), and the PostgreSQL integration suite (`backend/tests/tasklyn.test.ts`) have not been executed in this environment because no PostgreSQL instance/Docker daemon was running locally.
- **Real-time delivery:** Notifications load on page/session fetch rather than pushing over WebSockets or SSE.
- **Attachment storage:** Description images are stored as size-bounded data URLs in JSON rather than external object storage.

### What Could Be Improved With More Time
- Add WebSocket / Server-Sent Events (SSE) for real-time notification badges and live board updates.
- Move inline image attachments to S3 / Cloudflare R2 with signed upload URLs.
- Add email invitations for unregistered teammates and password-reset flows.
- Add CI/CD (GitHub Actions) running typechecks, builds, and Supertest against an ephemeral Postgres service container.

---

## AI Tools Used
- **Figma Make:** Used to generate the initial Tasklyn UI design, soft-glassmorphism design tokens, and frontend component structure.
- **Antigravity (AI Coding Assistant):** Used to architect and implement the modular Express/TypeScript/Prisma/PostgreSQL backend, design the relational schema and strict workflow/audit services, integrate the React frontend with the REST API, write the Vitest/Supertest test suite, and author project documentation (`AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `DESIGN.md`, `PROGRESS.md`, `README.md`).
