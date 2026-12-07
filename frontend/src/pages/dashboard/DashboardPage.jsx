import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, ClipboardList, FolderKanban, Plus, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardApi } from '../../api/dashboardApi';
import { projectApi } from '../../api/projectApi';
import { taskApi } from '../../api/taskApi';
import { activityApi } from '../../api/activityApi';
import { queryKeys, STATUS_LABELS, TASK_STATUSES, PRIORITY_LABELS, TASK_PRIORITIES } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, ProgressBar, StatCard, AvatarStack } from '../../components/ui';
import { formatDate, isOverdue, prettyEnum } from '../../utils/format';
import { Activity as ActivityIcon } from 'lucide-react';

const statusColors = { TODO: '#94a3b8', IN_PROGRESS: '#3b82f6', IN_REVIEW: '#d97706', COMPLETED: '#16a34a' };
const priorityColors = { LOW: '#94a3b8', MEDIUM: '#3b82f6', HIGH: '#f97316', URGENT: '#dc2626' };

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><span className="legend-dot" style={{ background: payload[0].color || payload[0].payload.fill }} /><strong>{payload[0].name || payload[0].payload.label}</strong><b>{payload[0].value}</b></div>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const dashboard = useQuery({ queryKey: queryKeys.dashboard, queryFn: dashboardApi.get });
  const projectsQuery = useQuery({ queryKey: queryKeys.projects, queryFn: projectApi.list });
  const projects = projectsQuery.data || [];
  const taskQueries = useQueries({ queries: projects.map((project) => ({ queryKey: queryKeys.tasks(project.id), queryFn: () => taskApi.byProject(project.id), enabled: projectsQuery.isSuccess })) });
  const allTasks = useMemo(() => taskQueries.flatMap((query) => query.data || []), [taskQueries]);
  const recentTasks = useMemo(() => [...allTasks].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 6), [allTasks]);
  const activityQueries = useQueries({ queries: recentTasks.map((task) => ({ queryKey: queryKeys.activities(task.id), queryFn: () => activityApi.byTask(task.id), enabled: true })) });
  const recentActivity = activityQueries.flatMap((query) => query.data || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
  const myTasksQuery = useQuery({ queryKey: queryKeys.myTasks, queryFn: taskApi.mine });

  if (dashboard.isLoading || projectsQuery.isLoading) return <LoadingState />;
  if (dashboard.isError || projectsQuery.isError) return <ErrorState message="Your dashboard could not be loaded." onRetry={() => { dashboard.refetch(); projectsQuery.refetch(); }} />;
  if (taskQueries.some((query) => query.isError)) return <ErrorState message="Project tasks could not be loaded for dashboard sections." onRetry={() => taskQueries.forEach((query) => query.refetch())} />;
  const data = dashboard.data || {};
  const statusData = TASK_STATUSES.map((status) => ({ name: STATUS_LABELS[status], value: Number(data.tasksByStatus?.[status] || 0), fill: statusColors[status] }));
  const priorityData = TASK_PRIORITIES.map((priority) => ({ name: PRIORITY_LABELS[priority], value: Number(data.tasksByPriority?.[priority] || 0), fill: priorityColors[priority] }));
  const completion = data.totalTasks ? Math.round((data.completedTasks / data.totalTasks) * 100) : 0;
  const upcoming = allTasks.filter((task) => task.dueDate && task.status !== 'COMPLETED' && !isOverdue(task)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const myTasks = (myTasksQuery.data || []).filter((task) => task.status !== 'COMPLETED').slice(0, 5);
  const workload = data.memberWorkload || [];
  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  return <>
    <div className="welcome-strip"><div><h1 className="welcome-title">Good to see you, {user?.name?.split(' ')[0] || 'there'}.</h1><p className="welcome-copy">Here’s what’s happening across your workspace today.</p></div><div className="welcome-date">{today}</div></div>
    <div className="stats-grid"><StatCard label="Teams" value={data.totalTeams ?? 0} icon={Users} /><StatCard label="Projects" value={data.totalProjects ?? 0} icon={FolderKanban} /><StatCard label="Open tasks" value={data.pendingTasks ?? 0} detail={`${data.inProgressTasks ?? 0} currently in progress`} icon={ClipboardList} /><StatCard label="Completed" value={data.completedTasks ?? 0} detail={`${completion}% of visible tasks`} icon={CheckCircle2} accent="emerald" /><StatCard label="Overdue" value={data.overdueTasks ?? 0} detail="Open tasks past deadline" icon={AlertTriangle} accent="rose" /></div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-heading"><div><h2>Task health</h2><p>Distribution across your teams’ projects</p></div><span className="metric-chip">{completion}% complete</span></div>
        {Number(data.totalTasks) ? <div className="chart-row"><div><div className="chart-caption">BY STATUS</div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusData} margin={{ top: 8, right: 7, left: -22, bottom: 3 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} /><Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,.06)' }} /><Bar dataKey="value" radius={[4, 4, 0, 0]}>{statusData.map((item) => <Cell key={item.name} fill={item.fill} />)}</Bar></BarChart></ResponsiveContainer></div></div>
          <div><div className="chart-caption">BY PRIORITY</div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={priorityData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74} paddingAngle={3} stroke="none">{priorityData.map((item) => <Cell key={item.name} fill={item.fill} />)}</Pie><Tooltip content={<ChartTooltip />} /></PieChart></ResponsiveContainer></div><div className="chart-legend">{priorityData.map((item) => <span key={item.name}><i style={{ background: item.fill }} />{item.name}<b>{item.value}</b></span>)}</div></div></div> : <EmptyState icon={ClipboardList} title="No project tasks yet" description="Create a team project and add tasks to see your real workspace metrics." action={<button className="button button-primary button-sm" onClick={() => navigate('/projects', { state: { openCreate: true } })}><Plus size={14} /> New project</button>} />}
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Project progress</h2><p>Completion from the backend</p></div><Link to="/projects">All projects <ArrowRight size={12} /></Link></div>
        {projects.length ? <div className="project-progress-list">{projects.slice(0, 6).map((project) => <div className="project-progress-item" key={project.id}><div className="project-progress-title"><Link to={`/projects/${project.id}`}>{project.name}</Link><span>{project.completionPercentage ?? 0}%</span></div><ProgressBar value={project.completionPercentage} label={`${project.name} progress`} /></div>)}</div> : <EmptyState icon={FolderKanban} title="No projects yet" description="Projects you can access will appear here." action={<button className="button button-primary button-sm" onClick={() => navigate('/projects', { state: { openCreate: true } })}><Plus size={14} /> Create project</button>} />}
      </section>
    </div>
    <div className="dashboard-grid dashboard-bottom">
      <section className="panel"><div className="panel-heading"><div><h2>My next tasks</h2><p>Your assigned work with upcoming due dates</p></div><Link to="/my-tasks">View all <ArrowRight size={12} /></Link></div>
        {myTasksQuery.isLoading ? <LoadingState compact /> : myTasks.length ? <div className="dashboard-tasks">{myTasks.map((task) => <button className="task-row task-row-button" key={task.id} onClick={() => navigate(`/projects/${task.projectId}`, { state: { taskId: task.id } })}><span className={`task-mini-status status-${task.status.toLowerCase()}`} /><span className="task-row-main"><strong>{task.title}</strong><small><Badge value={task.status}>{STATUS_LABELS[task.status]}</Badge><Badge value={task.priority}>{PRIORITY_LABELS[task.priority]}</Badge></small></span><span className={`task-due ${isOverdue(task) ? 'overdue' : ''}`}>{task.dueDate ? <>{isOverdue(task) && <AlertTriangle size={12} />}{formatDate(task.dueDate, 'MMM d')}</> : 'No due date'}</span></button>)}</div> : <EmptyState icon={CheckCircle2} title="No assigned work" description="Tasks assigned to you will appear here." />}
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Upcoming deadlines</h2><p>Open tasks due soon</p></div><CalendarClock size={16} className="muted-icon" /></div>
        {taskQueries.some((query) => query.isLoading) ? <LoadingState compact /> : upcoming.length ? <div className="deadline-list">{upcoming.map((task) => <button className="deadline-row" key={task.id} onClick={() => navigate(`/projects/${task.projectId}`, { state: { taskId: task.id } })}><span className="deadline-date"><b>{formatDate(task.dueDate, 'dd')}</b><small>{formatDate(task.dueDate, 'MMM')}</small></span><span className="deadline-task"><strong>{task.title}</strong><small>Task {task.id}</small></span><AvatarStack users={task.assignees || []} max={2} /></button>)}</div> : <EmptyState icon={CalendarClock} title="Clear runway" description="There are no upcoming due dates in your visible projects." />}
      </section>
    </div>
    <div className="dashboard-grid dashboard-bottom">
      <section className="panel"><div className="panel-heading"><div><h2>Team workload</h2><p>Assigned tasks across visible team members</p></div><Users size={16} className="muted-icon" /></div>
        {workload.length ? <div className="workload-list">{workload.slice(0, 7).map((member) => <div className="workload-item" key={member.userId}><span>{member.name}</span><b>{member.assignedTasks} tasks</b><small className={member.overdueTasks ? 'deadline-late' : ''}>{member.overdueTasks} overdue</small></div>)}</div> : <EmptyState icon={Users} title="No team workload yet" description="Team workload appears when members have assigned tasks." />}
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Activity from recently updated tasks</p></div><Link to="/activity">Open feed <ArrowRight size={12} /></Link></div>
        {activityQueries.some((query) => query.isLoading) ? <LoadingState compact /> : recentActivity.length ? <div className="activity-list">{recentActivity.map((item) => <div className="activity-item" key={item.id}><span className="activity-dot"><Activity size={11} /></span><span className="activity-copy"><strong>{prettyEnum(item.action)}</strong><small>{formatDate(item.createdAt, 'MMM d, h:mm a')}</small></span></div>)}</div> : <EmptyState icon={ActivityIcon} title="No activity to show" description="Task history will appear as your team works." />}
      </section>
    </div>
  </>;
}
