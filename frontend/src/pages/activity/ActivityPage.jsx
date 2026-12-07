import { useMemo, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight, Filter } from 'lucide-react';
import { activityApi } from '../../api/activityApi';
import { projectApi } from '../../api/projectApi';
import { taskApi } from '../../api/taskApi';
import { queryKeys } from '../../constants';
import { ActivityLine } from '../../components/tasks/ActivityList';
import { EmptyState, ErrorState, LoadingState, PageHeader, Select } from '../../components/ui';

export default function ActivityPage() {
  const projectsQuery = useQuery({ queryKey: queryKeys.projects, queryFn: projectApi.list });
  const projects = projectsQuery.data || [];
  const taskQueries = useQueries({ queries: projects.map((project) => ({ queryKey: queryKeys.tasks(project.id), queryFn: () => taskApi.byProject(project.id), enabled: true })) });
  const tasks = taskQueries.flatMap((query) => query.data || []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 20);
  const activityQueries = useQueries({ queries: tasks.map((task) => ({ queryKey: queryKeys.activities(task.id), queryFn: () => activityApi.byTask(task.id), enabled: true })) });
  const [filter, setFilter] = useState('');
  const navigate = useNavigate();
  const allActivity = useMemo(() => activityQueries.flatMap((query) => query.data || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')), [activityQueries]);
  const filtered = allActivity.filter((item) => !filter || item.action === filter);
  if (projectsQuery.isLoading || taskQueries.some((query) => query.isLoading)) return <LoadingState />;
  if (projectsQuery.isError || taskQueries.some((query) => query.isError)) return <ErrorState message="Workspace activity could not be loaded." onRetry={() => { projectsQuery.refetch(); taskQueries.forEach((query) => query.refetch()); }} />;
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const actions = [...new Set(allActivity.map((item) => item.action))];
  return <>
    <PageHeader eyebrow="TEAM MOMENTUM" title="Activity" description="A recent timeline of changes on your tasks." actions={<span className="activity-scope"><Activity size={13} /> Latest 20 recently updated tasks</span>} />
    <div className="toolbar"><div className="filter-label"><Filter size={14} /> Filter activity</div><Select aria-label="Filter activity action" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">All activity types</option>{actions.map((action) => <option value={action} key={action}>{action.replaceAll('_', ' ')}</option>)}</Select><span className="toolbar-count">{filtered.length} events</span></div>
    <section className="panel activity-feed">{filtered.length ? filtered.map((item) => { const task = tasksById.get(item.taskId); return <div className="activity-feed-row" key={item.id}><ActivityLine item={item} /><div className="activity-feed-task">{task ? <button className="text-action" onClick={() => navigate(`/projects/${task.projectId}`, { state: { taskId: task.id } })}>{task.title} <ArrowUpRight size={12} /></button> : <span>Task #{item.taskId}</span>}</div>{task && <Link to={`/projects/${task.projectId}`} className="activity-project-link">Project <ArrowUpRight size={11} /></Link>}</div>; }) : <EmptyState icon={Activity} title="No activity found" description={allActivity.length ? 'Try another activity filter.' : 'Your task activity will appear here as you work.'} />}</section>
  </>;
}
