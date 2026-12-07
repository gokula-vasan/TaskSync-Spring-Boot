import { api, dataOf } from './client';

export const taskApi = {
  mine: async () => dataOf(await api.get('/tasks/my-tasks')),
  byProject: async (projectId, params = {}, config = {}) => dataOf(await api.get(`/projects/${projectId}/tasks`, { params, ...config })),
  get: async (id) => dataOf(await api.get(`/tasks/${id}`)),
  create: async (payload) => dataOf(await api.post('/tasks', payload)),
  update: async (id, payload) => dataOf(await api.put(`/tasks/${id}`, payload)),
  updateStatus: async (id, payload) => dataOf(await api.patch(`/tasks/${id}/status`, payload)),
  updateAssignees: async (id, payload) => dataOf(await api.patch(`/tasks/${id}/assignees`, payload)),
  remove: async (id) => api.delete(`/tasks/${id}`),
  comments: async (id) => dataOf(await api.get(`/tasks/${id}/comments`)),
  addComment: async (id, payload) => dataOf(await api.post(`/tasks/${id}/comments`, payload)),
  updateComment: async (id, payload) => dataOf(await api.put(`/comments/${id}`, payload)),
  removeComment: async (id) => api.delete(`/comments/${id}`),
};
