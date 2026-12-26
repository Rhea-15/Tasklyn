import type { ApiComment } from '../types/api'
import { apiRequest } from './client'

export const commentsApi = {
  create(projectId: string, issueId: string, content: string) {
    return apiRequest<{ comment: ApiComment }>(
      `/projects/${projectId}/issues/${issueId}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      },
    )
  },
  update(projectId: string, issueId: string, commentId: string, content: string) {
    return apiRequest<{ comment: ApiComment }>(
      `/projects/${projectId}/issues/${issueId}/comments/${commentId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ content }),
      },
    )
  },
  delete(projectId: string, issueId: string, commentId: string) {
    return apiRequest<void>(
      `/projects/${projectId}/issues/${issueId}/comments/${commentId}`,
      {
        method: 'DELETE',
      },
    )
  },
}

