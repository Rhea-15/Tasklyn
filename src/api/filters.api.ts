import type { ApiSavedFilter } from '../types/api'
import { apiRequest } from './client'

export const filtersApi = {
  list(projectId: string) {
    return apiRequest<{ savedFilters: ApiSavedFilter[] }>(
      `/projects/${projectId}/saved-filters`,
    )
  },
  create(
    projectId: string,
    input: {
      name: string
      filters: ApiSavedFilter['filters']
    },
  ) {
    return apiRequest<{ savedFilter: ApiSavedFilter }>(
      `/projects/${projectId}/saved-filters`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    )
  },
  delete(projectId: string, filterId: string) {
    return apiRequest<void>(`/projects/${projectId}/saved-filters/${filterId}`, {
      method: 'DELETE',
    })
  },
}

