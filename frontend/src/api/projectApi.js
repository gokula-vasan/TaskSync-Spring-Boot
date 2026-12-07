import { api, dataOf } from './client';

export const projectApi = {
  list: async () => dataOf(await api.get('/projects')),
  get: async (id) => dataOf(await api.get(`/projects/${id}`)),
  create: async (payload) => dataOf(await api.post('/projects', payload)),
  update: async (id, payload) => dataOf(await api.put(`/projects/${id}`, payload)),
  remove: async (id) => api.delete(`/projects/${id}`),
  analytics: async (id) => dataOf(await api.get(`/projects/${id}/analytics`)),
};
