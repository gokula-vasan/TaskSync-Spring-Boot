import { api, dataOf } from './client';

export const activityApi = {
  byTask: async (taskId) => dataOf(await api.get(`/tasks/${taskId}/activities`)),
};
