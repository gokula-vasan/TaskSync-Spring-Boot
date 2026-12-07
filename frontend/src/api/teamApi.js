import { api, dataOf } from './client';

export const teamApi = {
  list: async () => dataOf(await api.get('/teams')),
  get: async (id) => dataOf(await api.get(`/teams/${id}`)),
  create: async (payload) => dataOf(await api.post('/teams', payload)),
  update: async (id, payload) => dataOf(await api.put(`/teams/${id}`, payload)),
  remove: async (id) => api.delete(`/teams/${id}`),
  members: async (id) => dataOf(await api.get(`/teams/${id}/members`)),
  addMember: async (id, userId) => dataOf(await api.post(`/teams/${id}/members`, { userId })),
  updateRole: async (teamId, userId, role) => dataOf(await api.patch(`/teams/${teamId}/members/${userId}/role`, { role })),
  removeMember: async (teamId, userId) => api.delete(`/teams/${teamId}/members/${userId}`),
  projects: async (id) => dataOf(await api.get(`/teams/${id}/projects`)),
};
