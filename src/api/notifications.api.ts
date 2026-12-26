import type { ApiNotification } from '../types/api'
import { apiRequest } from './client'

export const notificationsApi = {
  list() {
    return apiRequest<{ notifications: ApiNotification[] }>('/notifications')
  },
  markRead(id: string) {
    return apiRequest<{ notification: ApiNotification }>(`/notifications/${id}/read`, {
      method: 'PATCH',
    })
  },
  markAllRead() {
    return apiRequest<{ updatedCount: number }>('/notifications/read-all', {
      method: 'PATCH',
    })
  },
}

