# Tasklyn — Architecture

## 1. Tech Stack
- **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Backend:** Node.js 24, Express.js, TypeScript
- **Database:** PostgreSQL + Prisma ORM
- **Validation:** Zod
- **Auth & Security:** `jsonwebtoken` (HttpOnly cookie JWT), `bcrypt`, `helmet`, `cors`, `express-rate-limit`
- **Testing:** Vitest + Supertest

## 2. Directory Map
```
Tasklyn/
├── AGENTS.md                 # Root agent rules, commands, non-negotiables
├── PRD.md                    # Product requirements & acceptance criteria
├── ARCHITECTURE.md           # System architecture & module boundaries
├── SCHEMA.md                 # Database schema, constraints & REST API contract
├── DESIGN.md                 # UI tokens, typography, layout & component patterns
├── PROGRESS.md               # Phase progress log & architectural decisions
├── README.md                 # Setup, usage, API & deployment documentation
├── DEPLOY_AWS.md             # AWS Free Plan Docker Compose deployment guide
├── docker-compose.aws.yml    # Production Compose stack (Postgres, Migrator, API, Nginx, Caddy)
├── Dockerfile.frontend       # Multi-stage Vite + Nginx frontend image
├── nginx.conf                # Nginx SPA + /api reverse proxy config
├── Caddyfile                 # Caddy automatic HTTPS reverse proxy
├── src/                      # React frontend
│   ├── api/                  # Typed REST API client & domain modules
│   ├── hooks/                # Data-fetching & auth hooks
│   ├── components/           # AuthScreen, SettingsView
│   ├── App.tsx               # Main application shell & view routing
│   ├── tasklyn.ts            # Shared frontend types, formatters & constants
│   ├── tasklyn-dashboard.tsx # Dashboard view & charts
│   ├── tasklyn-issues.tsx    # Issue list, form, detail, comments & history
│   ├── tasklyn-ui.tsx        # Design system primitives & Markdown renderer
│   └── index.css             # Tailwind v4 theme tokens & base styles
└── backend/                  # Express + Prisma API server
    ├── prisma/
    │   ├── schema.prisma     # PostgreSQL relational schema
    │   └── seed.ts           # Idempotent demo data seed
    ├── src/
    │   ├── config/           # Env validation (Zod) & Prisma client singleton
    │   ├── middleware/       # authenticate, authorize, validate, error-handler
    │   ├── services/         # workflow, issue (centralized mutations), audit, notification
    │   ├── modules/          # Modular domain slices (routes, controller, schema)
    │   │   ├── auth/
    │   │   ├── users/
    │   │   ├── projects/
    │   │   ├── members/
    │   │   ├── labels/
    │   │   ├── issues/
    │   │   ├── comments/
    │   │   ├── history/
    │   │   ├── notifications/
    │   │   └── saved-filters/
    │   ├── routes/           # Root API router (/api)
    │   ├── utils/            # AppError, asyncHandler, pagination, cookies
    │   ├── app.ts            # Express app factory (security, CORS, routes)
    │   └── server.ts         # HTTP server entrypoint
    ├── tests/                # Vitest + Supertest integration tests
    ├── .env.example          # Required environment variables template
    ├── package.json
    └── tsconfig.json
```

## 3. Key Architectural Boundaries
1. **Controllers are thin:** Controllers parse validated `req.body` / `req.params` / `req.query`, call a service, and return JSON. Controllers **never** directly call `prisma.issue.update` or bypass services.
2. **Centralized Issue Mutation (`issue.service.ts`):** All issue creates, updates, status transitions, and member-removal unassignments flow through `issue.service.ts` inside `prisma.$transaction`, ensuring atomic `IssueHistory` generation via `audit.service.ts`.
3. **Strict Workflow Isolation (`workflow.service.ts`):** Status transitions are forbidden on the generic `PATCH /issues/:issueId` endpoint and must go through `POST /issues/:issueId/transition`, which validates against the current DB status inside a transaction.
4. **Server-Side Authorization (`middleware/authenticate.ts`, `middleware/authorize.ts`):** Every project/issue route verifies JWT identity, `ProjectMember` membership, and `OWNER` role where required.
5. **Frontend API Client (`src/api/`):** All HTTP calls go through `src/api/client.ts` with `credentials: 'include'`, typed error handling, and no `localStorage` persistence of domain data.

## 4. Production Deployment Architecture (AWS EC2)
- **Single-Origin Reverse Proxy:** `Client (HTTPS)` → `Caddy (:80/:443, automatic Let's Encrypt TLS)` → `Nginx (web:80, SPA static files & /api/* proxy)` → `Express API (api:4000)` → `PostgreSQL (postgres:5432, private Docker network)`.
- **Prebuilt GHCR Images:** `tasklyn-api`, `tasklyn-migrator` (one-shot `prisma migrate deploy` & controlled seeding), and `tasklyn-web` are built locally and pulled on EC2 via [docker-compose.aws.yml](file:///f:/Tasklyn/docker-compose.aws.yml).

