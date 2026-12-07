import { api, dataOf } from './client';

export const notificationApi = {
  list: async () => dataOf(await api.get('/notifications')),
  unreadCount: async () => dataOf(await api.get('/notifications/unread-count')),
  markRead: async (id) => dataOf(await api.patch(`/notifications/${id}/read`)),
  markAllRead: async () => dataOf(await api.patch('/notifications/read-all')),
};
