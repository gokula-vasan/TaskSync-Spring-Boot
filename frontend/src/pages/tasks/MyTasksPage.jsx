import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, CheckCircle2, ListFilter, Search } from 'lucide-react';
import { taskApi } from '../../api/taskApi';
import { queryKeys, TASK_PRIORITIES, TASK_STATUSES } from '../../constants';
import { PageHeader, Select, LoadingState, ErrorState, StatCard } from '../../components/ui';
import TaskTable from '../../components/tasks/TaskTable';
import { isOverdue } from '../../utils/format';
import { useSearchParams } from 'react-router-dom';

export default function MyTasksPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const status = params.get('status') || '';
  const priority = params.get('priority') || '';
  const query = useQuery({ queryKey: queryKeys.myTasks, queryFn: taskApi.mine });
  const allTasks = useMemo(() => query.data || [], [query.data]);
  const tasks = useMemo(() => allTasks.filter((task) => (!status || task.status === status) && (!priority || task.priority === priority) && (!search || task.title.toLowerCase().includes(search.trim().toLowerCase()))), [allTasks, status, priority, search]);
  if (query.isLoading) return <LoadingState />;
  if (query.isError) return <ErrorState message="Your assigned tasks could not be loaded." onRetry={() => query.refetch()} />;
  const overdue = allTasks.filter(isOverdue).length;
  const completed = allTasks.filter((task) => task.status === 'COMPLETED').length;
  function setFilter(key, value) { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }); }
  return <>
    <PageHeader eyebrow="YOUR WORK" title="My tasks" description="Keep your commitments visible and move them forward." />
    <div className="stats-grid task-stats"><StatCard label="Assigned to me" value={allTasks.length} icon={ListFilter} /><StatCard label="Completed" value={completed} detail="Across your assigned work" icon={CheckCircle2} accent="emerald" /><StatCard label="Overdue" value={overdue} detail="Open tasks past their due date" icon={CalendarClock} accent="rose" /></div>
    <div className="toolbar"><div className="toolbar-search"><Search size={15} /><input className="input" aria-label="Search assigned tasks" placeholder="Find a task…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><Select aria-label="Filter by status" value={status} onChange={(event) => setFilter('status', event.target.value)}><option value="">All statuses</option>{TASK_STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}</Select><Select aria-label="Filter by priority" value={priority} onChange={(event) => setFilter('priority', event.target.value)}><option value="">All priorities</option>{TASK_PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
    <TaskTable tasks={tasks} emptyTitle={allTasks.length ? 'No matching tasks' : 'You’re all caught up'} emptyDescription={allTasks.length ? 'Try adjusting the search or filters.' : 'Tasks assigned to you will show up here.'} />
  </>;
}
