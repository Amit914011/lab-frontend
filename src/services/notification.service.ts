import api from '@/api/axiosClient';
import type { AppNotification } from '@/types';

export const notificationService = {
  list: (limit = 40) => api.get<{ data: AppNotification[]; unread: number }>('/notifications', { params: { limit } }).then((r) => r.data),
  setRead: (id: string, isRead: boolean) => api.patch(`/notifications/${id}/read`, { isRead }).then((r) => r.data),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`, { isRead: true }).then((r) => r.data),
  remove: (id: string) => api.delete(`/notifications/${id}`).then((r) => r.data),
  removeAll: (readOnly = false) => api.delete('/notifications', { params: readOnly ? { read: 1 } : undefined }).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};
