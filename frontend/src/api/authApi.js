import { api, dataOf } from './client';

export const authApi = {
  register: async (payload) => dataOf(await api.post('/auth/register', payload)),
  login: async (payload) => dataOf(await api.post('/auth/login', payload)),
  me: async () => dataOf(await api.get('/auth/me')),
};
