import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { taskApi } from '../api/taskApi';
import { queryKeys } from '../constants';
import { getApiError } from '../utils/format';

export function useTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ task, status }) => taskApi.updateStatus(task.id, { status, version: task.version }),
    onSuccess: (task, { previousProjectId }) => {
      queryClient.setQueryData(queryKeys.task(task.id), task);
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks(task.projectId || previousProjectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.myTasks });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      toast.success('Task status updated');
    },
    onError: (error, { task }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.task(task.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks(task.projectId) });
      toast.error(error?.response?.status === 409 ? 'This task changed elsewhere. Its latest version has been loaded.' : getApiError(error));
    },
  });
}
