import { api, dataOf } from './client';

export const dashboardApi = {
  get: async () => dataOf(await api.get('/dashboard')),
};
