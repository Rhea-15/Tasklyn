export type ProjectRole = 'OWNER' | 'MEMBER'
export type ApiIssueType = 'BUG' | 'TASK'
export type ApiIssueStatus = 'OPEN' | 'IN_PROGRESS' | 'IN_REVIEW' | 'CLOSED'
export type ApiIssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
export type ApiNotificationType = 'MENTION' | 'ASSIGNMENT' | 'STATUS_CHANGE' | 'COMMENT'

export interface ApiUser {
  id: string
  name: string
  email: string
  role?: 'MEMBER' | 'ADMIN'
  createdAt?: string
}

export interface ApiLabel {
  id: string
  name: string
  colour: string
}

export interface ApiProjectMember {
  id: string
  projectId: string
  userId: string
  role: ProjectRole
  joinedAt: string
  user: ApiUser
}

export interface ApiProject {
  id: string
  name: string
  identifier: string
  description: string
  ownerId: string
  owner: ApiUser
  members: ApiProjectMember[]
  labels: ApiLabel[]
  createdAt: string
  updatedAt: string
  _count?: { issues: number }
}

export interface ApiIssue {
  id: string
  projectId: string
  identifier: string
  title: string
  description: string
  descriptionImages?: Record<string, string>
  type: ApiIssueType
  status: ApiIssueStatus
  priority: ApiIssuePriority
  assigneeId: string | null
  assignee: ApiUser | null
  createdById: string
  createdBy: ApiUser
  labels: ApiLabel[]
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

export interface ApiComment {
  id: string
  issueId: string
  authorId: string
  author: ApiUser
  content: string
  createdAt: string
  updatedAt: string
}

export interface ApiHistoryEntry {
  id: string
  issueId: string
  actorId: string
  actor: ApiUser
  field: string
  oldValue: unknown
  newValue: unknown
  oldDisplay: string
  newDisplay: string
  createdAt: string
}

export interface ApiDashboardResponse {
  totalIssues: number
  addedThisWeek: number
  counts: Record<ApiIssueStatus, number>
  myIssues: ApiIssue[]
  recentActivity: Array<{
    id: string
    kind: 'history' | 'comment'
    actor: ApiUser
    issue: { id: string; identifier: string; title: string }
    field: string
    oldDisplay: string
    newDisplay: string
    createdAt: string
  }>
}

export interface ApiNotification {
  id: string
  recipientId: string
  actorId: string
  actor: ApiUser
  issueId: string
  issue: { id: string; identifier: string; title: string; projectId: string }
  commentId: string | null
  type: ApiNotificationType
  message: string
  isRead: boolean
  createdAt: string
}

export interface ApiSavedFilter {
  id: string
  userId: string
  projectId: string
  name: string
  filters: {
    query: string
    status: string
    priority: string
    assignee: string
    label: string
    type: string
  }
  createdAt: string
  updatedAt: string
}

export interface PaginatedIssuesResponse {
  issues: ApiIssue[]
  page: number
  limit: number
  totalResults: number
  totalPages: number
}

