import type { ApiUser } from '../types/api'
import { apiRequest } from './client'

export const authApi = {
  register(input: { name: string; email: string; password: string; role?: 'MEMBER' | 'ADMIN' }) {
    return apiRequest<{ user: ApiUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  login(input: { email: string; password: string }) {
    return apiRequest<{ user: ApiUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  logout() {
    return apiRequest<void>('/auth/logout', { method: 'POST' })
  },
  me() {
    return apiRequest<{ user: ApiUser }>('/auth/me')
  },
  updateProfile(input: { name?: string; email?: string }) {
    return apiRequest<{ user: ApiUser }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },
}

