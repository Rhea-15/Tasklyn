import type {
  ApiComment,
  ApiHistoryEntry,
  ApiIssue,
  ApiIssuePriority,
  ApiIssueStatus,
  ApiIssueType,
  PaginatedIssuesResponse,
} from '../types/api'
import { apiRequest } from './client'

export interface IssueListQuery {
  status?: ApiIssueStatus
  priority?: ApiIssuePriority
  assigneeId?: string
  labelId?: string
  type?: ApiIssueType
  search?: string
  page?: number
  limit?: number
}

export const issuesApi = {
  list(projectId: string, query: IssueListQuery = {}) {
    const params = new URLSearchParams()
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== '') params.set(k, String(v))
    })
    const qs = params.toString()
    return apiRequest<PaginatedIssuesResponse>(
      `/projects/${projectId}/issues${qs ? `?${qs}` : ''}`,
    )
  },
  get(projectId: string, issueId: string) {
    return apiRequest<{
      issue: ApiIssue
      comments: ApiComment[]
      history: ApiHistoryEntry[]
    }>(`/projects/${projectId}/issues/${issueId}`)
  },
  create(
    projectId: string,
    input: {
      title: string
      description?: string
      descriptionImages?: Record<string, string>
      type: ApiIssueType
      priority: ApiIssuePriority
      assigneeId?: string | null
      labelIds?: string[]
      dueDate?: string | null
      expectedUpdatedAt?: string
    },
  ) {
    return apiRequest<{ issue: ApiIssue }>(`/projects/${projectId}/issues`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  update(
    projectId: string,
    issueId: string,
    input: {
      title?: string
      description?: string
      descriptionImages?: Record<string, string> | null
      type?: ApiIssueType
      priority?: ApiIssuePriority
      assigneeId?: string | null
      labelIds?: string[]
      dueDate?: string | null
      expectedUpdatedAt?: string
    },
  ) {
    return apiRequest<{ issue: ApiIssue; history: ApiHistoryEntry[] }>(
      `/projects/${projectId}/issues/${issueId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    )
  },
  transition(projectId: string, issueId: string, status: ApiIssueStatus) {
    return apiRequest<{ issue: ApiIssue; history: ApiHistoryEntry[] }>(
      `/projects/${projectId}/issues/${issueId}/transition`,
      {
        method: 'POST',
        body: JSON.stringify({ status }),
      },
    )
  },
  delete(projectId: string, issueId: string) {
    return apiRequest<void>(`/projects/${projectId}/issues/${issueId}`, {
      method: 'DELETE',
    })
  },
}

