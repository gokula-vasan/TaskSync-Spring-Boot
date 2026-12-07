export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'];
export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
export const PROJECT_STATUSES = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD'];
export const TEAM_ROLES = ['TEAM_OWNER', 'TEAM_LEADER', 'TEAM_MEMBER'];

export const STATUS_LABELS = {
  TODO: 'To do', IN_PROGRESS: 'In progress', IN_REVIEW: 'In review', COMPLETED: 'Completed',
};
export const PRIORITY_LABELS = {
  LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', URGENT: 'Urgent',
};
export const ROLE_LABELS = {
  TEAM_OWNER: 'Owner', TEAM_LEADER: 'Leader', TEAM_MEMBER: 'Member',
};

export const queryKeys = {
  me: ['auth', 'me'], dashboard: ['dashboard'], teams: ['teams'],
  team: (id) => ['team', String(id)], members: (id) => ['team', String(id), 'members'],
  projects: ['projects'], teamProjects: (id) => ['team', String(id), 'projects'],
  project: (id) => ['project', String(id)], tasks: (id) => ['project', String(id), 'tasks'],
  myTasks: ['tasks', 'mine'], task: (id) => ['task', String(id)],
  comments: (id) => ['task', String(id), 'comments'], activities: (id) => ['task', String(id), 'activities'],
  notifications: ['notifications'], unread: ['notifications', 'unread'],
  projectAnalytics: (id) => ['project', String(id), 'analytics'],
};
