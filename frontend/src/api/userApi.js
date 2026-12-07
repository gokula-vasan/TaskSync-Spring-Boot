import { api, dataOf } from './client';

export const userApi = {
  search: async (q, config = {}) => dataOf(await api.get('/users/search', { params: { q }, ...config })),
  updateMe: async (payload) => dataOf(await api.put('/users/me', payload)),
};
