# Tasklyn — Database Schema & API Contract

## 1. Relational Schema (PostgreSQL / Prisma)

| Table | Key Fields | Constraints & Indexes |
|---|---|---|
| `User` | `id` (cuid), `name`, `email`, `passwordHash`, `role` (`MEMBER` \| `ADMIN`), `createdAt`, `updatedAt` | `email` UNIQUE |
| `Project` | `id` (cuid), `name`, `identifier`, `description`, `ownerId`, `nextIssueNumber`, `createdAt`, `updatedAt` | `identifier` UNIQUE (2–6 uppercase alphanumeric), FK `ownerId -> User` |
| `ProjectMember` | `id`, `projectId`, `userId`, `role` (`OWNER` \| `MEMBER`), `joinedAt` | UNIQUE `(projectId, userId)`, INDEX `(userId)` |
| `Issue` | `id`, `projectId`, `identifier`, `title`, `description`, `descriptionImages` (Json?), `type` (`BUG` \| `TASK`), `status` (`OPEN` \| `IN_PROGRESS` \| `IN_REVIEW` \| `CLOSED`), `priority` (`LOW` \| `MEDIUM` \| `HIGH` \| `URGENT`), `assigneeId?`, `createdById`, `dueDate?`, `createdAt`, `updatedAt` | UNIQUE `(projectId, identifier)`, INDEX `(projectId, status, updatedAt)`, INDEX `(projectId, assigneeId)` |
| `Label` | `id`, `projectId`, `name`, `colour`, `createdAt` | UNIQUE `(projectId, name)` |
| `IssueLabel` | `issueId`, `labelId` | PK `(issueId, labelId)`, Cascade delete |
| `Comment` | `id`, `issueId`, `authorId`, `content`, `createdAt`, `updatedAt`, `deletedAt?` | INDEX `(issueId, createdAt)` |
| `IssueHistory` | `id`, `issueId`, `actorId`, `field`, `oldValue` (Json?), `newValue` (Json?), `createdAt` | INDEX `(issueId, createdAt)` |
| `Notification` | `id`, `recipientId`, `actorId`, `issueId`, `commentId?`, `type`, `message`, `isRead`, `createdAt` | INDEX `(recipientId, isRead, createdAt)` |
| `SavedFilter` | `id`, `userId`, `projectId`, `name`, `filters` (Json), `createdAt`, `updatedAt` | INDEX `(userId, projectId)` |

### Concurrency & Integrity Rules
- **Issue Identifier Generation:** `Project.nextIssueNumber` is incremented atomically inside `prisma.$transaction` when creating an issue (`identifier = "${project.identifier}-${updatedProject.nextIssueNumber}"`).
- **Workflow Concurrency:** Transitions read the current issue inside `prisma.$transaction` and use an atomic conditional update (`updateMany` where `id` and `status === currentStatus`) so concurrent conflicting transitions cannot silently overwrite each other.
- **Last Owner Protection:** Removing a member or demoting an `OWNER` checks that at least one `OWNER` remains in `ProjectMember`.

## 2. REST API Endpoints (`/api`)

### Auth (`/api/auth`)
- `POST /register` — `{ name, email, password, role? }` → `201 { user }` + sets HttpOnly JWT cookie
- `POST /login` — `{ email, password }` → `200 { user }` + sets HttpOnly JWT cookie
- `POST /logout` — clears JWT cookie → `204`
- `GET /me` — returns `{ user }` (`401` if unauthenticated)
- `PATCH /me` — update `{ name?, email? }` → `200 { user }`

### Projects & Members (`/api/projects`)
- `GET /` — list projects where current user is a `ProjectMember`
- `POST /` — create project `{ name, identifier, description?, memberIds? }` (creator becomes `OWNER`)
- `POST /join` — join an existing project by `{ projectId }` (identifier or ID) as `MEMBER`
- `GET /:projectId` — project details + members + labels
- `PATCH /:projectId` — update name/description (`OWNER` only)
- `DELETE /:projectId` — delete project (`OWNER` only)
- `GET /:projectId/dashboard` — counts by status, weekly added count, recent activity, my assigned issues
- `GET /:projectId/members` — list project members
- `POST /:projectId/members` — add member `{ email, role? }` (`OWNER` only)
- `PATCH /:projectId/members/:userId` — update role (`OWNER` only)
- `DELETE /:projectId/members/:userId` — remove member & unassign their project issues (`OWNER` only)
- `GET /:projectId/labels` — list project labels
- `POST /:projectId/labels` — create label (`OWNER` only)
- `DELETE /:projectId/labels/:labelId` — delete label (`OWNER` only)

### Issues, Workflow, Comments & History (`/api/projects/:projectId/issues`)
- `GET /` — server-side filtered & paginated list (`status`, `priority`, `assigneeId`, `labelId`, `type`, `search`, `mine`, `page`, `limit`)
- `POST /` — create issue (auto-generates `identifier`, forces `status: OPEN`)
- `GET /:issueId` — full issue with labels, comments, and history
- `PATCH /:issueId` — update `title`, `description`, `descriptionImages`, `type`, `priority`, `assigneeId`, `labelIds`, `dueDate` (rejects `status` changes!)
- `DELETE /:issueId` — delete issue (creator or `OWNER`)
- `POST /:issueId/transition` — `{ status }` validated by `workflow.service.ts`
- `GET /:issueId/history` — chronological `IssueHistory` with resolved user display names
- `GET /:issueId/comments` — list non-deleted comments
- `POST /:issueId/comments` — create comment + parse `@[Name]` mentions + create notifications
- `PATCH /:issueId/comments/:commentId` — edit own comment + notify newly mentioned members
- `DELETE /:issueId/comments/:commentId` — soft-delete own comment

### Notifications & Saved Filters
- `GET /api/notifications` — list current user's notifications
- `PATCH /api/notifications/:id/read` — mark single notification read
- `PATCH /api/notifications/read-all` — mark all read
- `GET /api/projects/:projectId/saved-filters` — list current user's saved filters for project
- `POST /api/projects/:projectId/saved-filters` — create saved filter
- `PATCH /api/projects/:projectId/saved-filters/:filterId` — update own saved filter
- `DELETE /api/projects/:projectId/saved-filters/:filterId` — delete own saved filter

