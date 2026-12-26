import type { ApiDashboardResponse, ApiLabel, ApiProject, ApiProjectMember, ProjectRole } from '../types/api'
import { apiRequest } from './client'

export const projectsApi = {
  list() {
    return apiRequest<{ projects: ApiProject[] }>('/projects')
  },
  create(input: { name: string; identifier: string; description?: string; memberIds?: string[] }) {
    return apiRequest<{ project: ApiProject }>('/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  join(projectId: string) {
    return apiRequest<{ project: ApiProject }>('/projects/join', {
      method: 'POST',
      body: JSON.stringify({ projectId }),
    })
  },
  get(projectId: string) {
    return apiRequest<{ project: ApiProject }>(`/projects/${projectId}`)
  },
  update(projectId: string, input: { name?: string; description?: string }) {
    return apiRequest<{ project: ApiProject }>(`/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },
  dashboard(projectId: string) {
    return apiRequest<ApiDashboardResponse>(`/projects/${projectId}/dashboard`)
  },
  addMember(projectId: string, input: { email: string; role?: ProjectRole }) {
    return apiRequest<{ member: ApiProjectMember }>(`/projects/${projectId}/members`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  updateMemberRole(projectId: string, userId: string, role: ProjectRole) {
    return apiRequest<{ member: ApiProjectMember }>(`/projects/${projectId}/members/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    })
  },
  removeMember(projectId: string, userId: string) {
    return apiRequest<void>(`/projects/${projectId}/members/${userId}`, {
      method: 'DELETE',
    })
  },
  createLabel(projectId: string, input: { name: string; colour?: string }) {
    return apiRequest<{ label: ApiLabel }>(`/projects/${projectId}/labels`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  deleteLabel(projectId: string, labelId: string) {
    return apiRequest<void>(`/projects/${projectId}/labels/${labelId}`, {
      method: 'DELETE',
    })
  },
  delete(projectId: string) {
    return apiRequest<void>(`/projects/${projectId}`, {
      method: 'DELETE',
    })
  },
}

