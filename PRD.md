# Tasklyn — Product Requirements Document (PRD)

**Product:** Tasklyn  
**Category:** Collaborative Issue Tracking SaaS  
**Version:** 1.0  
**Status:** Full-Stack Implementation  

## 1. Product Overview & Goals
Tasklyn is a collaborative issue-tracking platform for small software development teams to organize projects, manage bugs and tasks, enforce a controlled workflow, collaborate via comments/@mentions, and maintain a reliable audit history of every change.

### Core Goals
1. Centralise project issues, bugs, and tasks.
2. Provide clear visibility into project progress via real-time dashboard statistics.
3. Enforce a strict, server-validated issue workflow (`OPEN → IN_PROGRESS → IN_REVIEW → CLOSED → OPEN`).
4. Maintain an atomic, tamper-proof audit trail (`IssueHistory`) for every field modification.
5. Enable collaboration via persistent comments, `@mentions`, and in-app notifications.
6. Support server-side search, multi-filter combinations, pagination, and persistent user-scoped saved filters.
7. Preserve the existing Tasklyn soft-glassmorphism UI across desktop, tablet, and mobile.

## 2. User Personas & Roles

### Project Owner (`OWNER`)
- Create and update project details.
- Invite/add and remove project members (cannot remove the last owner).
- Manage member roles and project labels.
- Full issue, comment, history, and saved filter capabilities.

### Project Member (`MEMBER`)
- View projects they belong to.
- Create and edit issues within their projects.
- Assign issues to project members and transition issues through permitted workflow stages.
- Comment, `@mention` project members, view issue history, and manage personal saved filters.
- Cannot manage project membership or project settings.

## 3. MVP Scope & Core User Flows
1. **Authentication & Profile:** Register (with `Member` / `Admin` account role selection), Login, Logout, Get Current User, and Update Profile (`/api/auth/*`) using `HttpOnly` cookie JWT + `bcrypt`.
2. **Projects & Membership:** List accessible projects, create project (unique 2–6 char identifier), join project by Project ID (`POST /api/projects/join`), update/delete project (Owner), add/remove members (Owner), manage project labels (Owner), list members, and dashboard stats.
3. **Issues:** Create (with atomic per-project sequence `PP-1`, `PP-2`, ...), list with server-side filters/search/pagination, view detail, edit fields (title, Markdown description, type, priority, assignee, labels, due date), delete (if permitted).
4. **Workflow Engine:** Dedicated `/api/projects/:projectId/issues/:issueId/transition` endpoint enforcing:
   - `OPEN → IN_PROGRESS`
   - `IN_PROGRESS → IN_REVIEW`
   - `IN_REVIEW → CLOSED`
   - `CLOSED → OPEN`
   - All other transitions (including same-status no-ops) rejected with `400 Bad Request`.
5. **Audit History:** Centralized `issue.service.ts` compares old vs. new values inside a Prisma `$transaction` and writes `IssueHistory` rows for `title`, `description`, `type`, `status`, `priority`, `assignee`, `labels`, and `dueDate`.
6. **Comments & @Mentions:** Persistent Markdown comments, edit/delete own comments, `@[Name]` mention parsing, and transactional in-app `Notification` creation for mentioned project members (excluding author).
7. **Saved Filters:** User- and project-scoped persistent filter presets.

## 4. Acceptance Criteria
- Unauthenticated requests to protected routes return `401`.
- Non-members attempting to access a project or its issues receive `403`.
- Members attempting owner-only actions receive `403`.
- Invalid workflow transitions return `400` even when called directly via API.
- Every issue mutation creates accurate `IssueHistory` rows atomically; failed transactions leave zero partial history.
- Assignees and labels from outside the issue's project are rejected (`400`).
- All list filtering, text search, and pagination happen server-side in PostgreSQL.
- Frontend builds cleanly (`npm run build`) and preserves the Tasklyn visual identity.
- Backend automated test suite (Vitest + Supertest) passes against PostgreSQL.

