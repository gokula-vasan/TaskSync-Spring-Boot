import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Activity, ArrowLeft, BarChart3, BriefcaseBusiness, CalendarDays, CheckCircle2, List, Plus, Search, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { activityApi } from '../../api/activityApi';
import { projectApi } from '../../api/projectApi';
import { taskApi } from '../../api/taskApi';
import { teamApi } from '../../api/teamApi';
import { queryKeys, PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES, STATUS_LABELS } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { useProjectRealtime } from '../../context/WebSocketContext';
import KanbanBoard from '../../components/tasks/KanbanBoard';
import TaskForm from '../../components/tasks/TaskForm';
import TaskDetailsDrawer from '../../components/tasks/TaskDetailsDrawer';
import { ActivityLine } from '../../components/tasks/ActivityList';
import { AvatarStack, Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, LoadingState, Modal, ProgressBar, Select, Textarea } from '../../components/ui';
import { canManage, formatDate, getApiError, isOverdue } from '../../utils/format';

const projectSchema = z.object({ name: z.string().trim().min(1, 'Project name is required').max(160), description: z.string().max(2000).optional(), status: z.enum(PROJECT_STATUSES), startDate: z.string().optional(), deadline: z.string().optional() }).refine((value) => !value.startDate || !value.deadline || value.deadline >= value.startDate, { path: ['deadline'], message: 'Deadline must be on or after the start date' });

function ProjectEditForm({ project, onSubmit, onCancel, pending }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(projectSchema), defaultValues: { name: project.name, description: project.description || '', status: project.status, startDate: project.startDate || '', deadline: project.deadline || '' } });
  return <form onSubmit={handleSubmit((values) => onSubmit({ ...values, teamId: project.teamId, startDate: values.startDate || null, deadline: values.deadline || null }))}><div className="form-grid"><Field label="Project name" required error={errors.name?.message} className="field-full"><Input autoFocus maxLength={160} {...register('name')} /></Field><Field label="Status"><Select {...register('status')}>{PROJECT_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</Select></Field><Field label="Start date"><Input type="date" {...register('startDate')} /></Field><Field label="Description" className="field-full"><Textarea maxLength={2000} {...register('description')} /></Field><Field label="Deadline" className="field-full" error={errors.deadline?.message}><Input type="date" {...register('deadline')} /></Field></div><div className="form-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={pending}>Save changes</Button></div></form>;
}

function ActivityList({ items }) {
  if (!items.length) return <EmptyState icon={Activity} title="No activity yet" description="Task history will show up here as work changes." />;
  return <div className="activity-list panel">{items.map((item) => <ActivityLine key={item.id} item={item} />)}</div>;
}

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const { user } = useAuth();
  const client = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [view, setView] = useState('board');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [dueFilter, setDueFilter] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const incomingTaskId = location.state?.taskId;
  const taskId = selectedTaskId ?? (incomingTaskId ? Number(incomingTaskId) : null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const projectQuery = useQuery({ queryKey: queryKeys.project(id), queryFn: () => projectApi.get(id), enabled: Number.isFinite(id) });
  const project = projectQuery.data;
  const tasksQuery = useQuery({ queryKey: queryKeys.tasks(id), queryFn: () => taskApi.byProject(id), enabled: Number.isFinite(id) });
  const membersQuery = useQuery({ queryKey: ['project-team-members', project?.teamId], queryFn: () => teamApi.members(project.teamId), enabled: Boolean(project?.teamId) });
  const analyticsQuery = useQuery({ queryKey: queryKeys.projectAnalytics(id), queryFn: () => projectApi.analytics(id), enabled: Number.isFinite(id) });
  const allTasks = useMemo(() => tasksQuery.data || [], [tasksQuery.data]);
  const sortedForActivity = useMemo(() => [...allTasks].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 12), [allTasks]);
  const activityQueries = useQueries({ queries: sortedForActivity.map((task) => ({ queryKey: queryKeys.activities(task.id), queryFn: () => activityApi.byTask(task.id), enabled: view === 'activity' })) });
  useProjectRealtime(id);

  const members = membersQuery.data || [];
  const role = members.find((member) => member.userId === user?.id)?.role;
  const manager = canManage(role);

  const createTask = useMutation({ mutationFn: (payload) => taskApi.create({ ...payload, projectId: id }), onSuccess: (task) => { client.invalidateQueries({ queryKey: queryKeys.tasks(id) }); client.invalidateQueries({ queryKey: queryKeys.dashboard }); client.invalidateQueries({ queryKey: queryKeys.projects }); setCreateOpen(false); toast.success('Task created'); setSelectedTaskId(task.id); }, onError: (error) => toast.error(getApiError(error)) });
  const updateProject = useMutation({ mutationFn: (payload) => projectApi.update(id, payload), onSuccess: (next) => { client.setQueryData(queryKeys.project(id), next); client.invalidateQueries({ queryKey: queryKeys.projects }); client.invalidateQueries({ queryKey: queryKeys.teamProjects(next.teamId) }); setEditOpen(false); toast.success('Project updated'); }, onError: (error) => toast.error(getApiError(error)) });
  const deleteProject = useMutation({ mutationFn: () => projectApi.remove(id), onSuccess: () => { setConfirmDelete(false); client.invalidateQueries({ queryKey: queryKeys.projects }); client.invalidateQueries({ queryKey: queryKeys.teamProjects(project.teamId) }); toast.success('Project deleted'); navigate('/projects'); }, onError: (error) => toast.error(getApiError(error)) });
  const statusMutation = useMutation({
    mutationFn: ({ task, status }) => taskApi.updateStatus(task.id, { status, version: task.version }),
    onMutate: async ({ task, status }) => { await client.cancelQueries({ queryKey: queryKeys.tasks(id) }); const previous = client.getQueryData(queryKeys.tasks(id)); client.setQueryData(queryKeys.tasks(id), (items = []) => items.map((item) => item.id === task.id ? { ...item, status } : item)); return { previous }; },
    onSuccess: (updated) => { client.setQueryData(queryKeys.task(updated.id), updated); client.setQueryData(queryKeys.tasks(id), (items = []) => items.map((item) => item.id === updated.id ? updated : item)); client.invalidateQueries({ queryKey: queryKeys.dashboard }); client.invalidateQueries({ queryKey: queryKeys.projects }); client.invalidateQueries({ queryKey: queryKeys.projectAnalytics(id) }); toast.success('Task moved'); },
    onError: (error, _variables, context) => { if (context) client.setQueryData(queryKeys.tasks(id), context.previous); client.invalidateQueries({ queryKey: queryKeys.tasks(id) }); toast.error(error?.response?.status === 409 ? 'This task was updated by someone else. The latest board is loaded.' : getApiError(error)); },
  });

  const filteredTasks = useMemo(() => allTasks.filter((task) => (!statusFilter || task.status === statusFilter) && (!priorityFilter || task.priority === priorityFilter) && (!assigneeFilter || task.assignees?.some((assignee) => String(assignee.id) === assigneeFilter)) && (!search || task.title.toLowerCase().includes(search.trim().toLowerCase())) && (!dueFilter || (dueFilter === 'overdue' ? isOverdue(task) : dueFilter === 'upcoming' ? Boolean(task.dueDate && !isOverdue(task) && task.status !== 'COMPLETED') : !task.dueDate))), [allTasks, statusFilter, priorityFilter, assigneeFilter, dueFilter, search]);
  const activity = activityQueries.flatMap((query) => query.data || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 30);

  if (projectQuery.isLoading) return <LoadingState />;
  if (projectQuery.isError) return <ErrorState message="This project could not be loaded. It may have been removed or you may not have access." onRetry={() => projectQuery.refetch()} />;
  if (!project) return <LoadingState />;
  const analytics = analyticsQuery.data || {};
  function openTask(task) { setSelectedTaskId(task.id); }
  function closeTask() { setSelectedTaskId(null); if (incomingTaskId) navigate(location.pathname, { replace: true, state: null }); }
  function canMoveTask(task) { return manager || task.assignees?.some((assignee) => String(assignee.id) === String(user?.id)); }

  return <>
    <Link to="/projects" className="back-link"><ArrowLeft size={13} /> All projects</Link>
    <div className="project-detail-top"><div className="detail-icon"><BriefcaseBusiness size={20} /></div><div className="detail-main"><div className="detail-name-row"><h1>{project.name}</h1><Badge value={project.status}>{project.status.replaceAll('_', ' ')}</Badge></div><p>{project.description || 'No project description.'}</p><div className="detail-meta-line"><span>{project.deadline ? <><CalendarDays size={12} /> Deadline {formatDate(project.deadline)}</> : 'No deadline'}</span><span>Team #{project.teamId}</span><span>{role ? role.replace('TEAM_', '').toLowerCase() : 'Member'}</span></div></div><div className="detail-actions">{manager && <Button variant="secondary" onClick={() => setEditOpen(true)}>Edit project</Button>}{manager && <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)} aria-label="Delete project"><Trash2 size={14} /></Button>}</div></div>
    <div className="project-metrics"><div><span><List size={15} /></span><small>Total tasks</small><strong>{analytics.totalTasks ?? allTasks.length}</strong></div><div><span><CheckCircle2 size={15} /></span><small>Completed</small><strong>{analytics.completedTasks ?? allTasks.filter((task) => task.status === 'COMPLETED').length}</strong></div><div className="project-progress-metric"><div><small>Project progress</small><b>{analytics.completionPercentage ?? project.completionPercentage ?? 0}%</b></div><ProgressBar value={analytics.completionPercentage ?? project.completionPercentage} /></div><div><span><Users size={15} /></span><small>Team members</small><strong>{membersQuery.data?.length ?? '—'}</strong></div></div>
    <div className="board-toolbar"><div className="toolbar-search"><Search size={15} /><Input aria-label="Search project tasks" placeholder="Search tasks…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><Select aria-label="Filter task status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option>{TASK_STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABELS[value]}</option>)}</Select><Select aria-label="Filter task priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="">All priorities</option>{TASK_PRIORITIES.map((value) => <option key={value} value={value}>{value}</option>)}</Select><Select aria-label="Filter task assignee" value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}><option value="">All assignees</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}</Select><Select aria-label="Filter tasks by due date" value={dueFilter} onChange={(event) => setDueFilter(event.target.value)}><option value="">Any due date</option><option value="upcoming">Upcoming</option><option value="overdue">Overdue</option><option value="none">No due date</option></Select><div className="view-toggle"><button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}><SlidersHorizontal size={13} /> Board</button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><List size={13} /> List</button><button className={view === 'activity' ? 'active' : ''} onClick={() => setView('activity')}><Activity size={13} /> Activity</button></div>{manager && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus size={14} /> Task</Button>}</div>
    <div className="subtle-count-line">{filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}{filteredTasks.length !== allTasks.length ? ' matching filters' : ''} · {manager ? 'You can manage this project' : 'Task changes are available to assigned members'}</div>
    {tasksQuery.isLoading ? <LoadingState /> : tasksQuery.isError ? <ErrorState message="Tasks could not be loaded." onRetry={() => tasksQuery.refetch()} /> : !allTasks.length ? <section className="panel"><EmptyState icon={List} title="A clear board" description={manager ? 'Add your first task to get this project moving.' : 'Tasks will appear here when a project lead creates them.'} action={manager && <Button onClick={() => setCreateOpen(true)}><Plus size={15} /> Add task</Button>} /></section> : view === 'board' ? <KanbanBoard tasks={filteredTasks} onOpen={openTask} canMove={canMoveTask} canCreate={manager} onCreate={() => setCreateOpen(true)} onMove={(task, status) => { if (!canMoveTask(task)) { toast.error('Only project leads and task assignees can change status.'); return; } statusMutation.mutate({ task, status }); }} /> : view === 'list' ? <ProjectTaskList tasks={filteredTasks} onOpen={openTask} /> : <section className="panel"><div className="panel-heading"><div><h2>Recent project activity</h2><p>History for the 12 most recently updated tasks; each task’s activity endpoint is requested only while this tab is open.</p></div><BarChart3 size={16} className="muted-icon" /></div>{activityQueries.some((query) => query.isLoading) ? <LoadingState compact /> : activity.length ? <div className="activity-list">{activity.map((item) => <div className="activity-row" key={item.id}><ActivityLine item={item} /><button className="text-action" onClick={() => { const task = allTasks.find((item) => item.id === item.taskId); if (task) openTask(task); }}>Open task</button></div>)}</div> : <ActivityList items={[]} />}</section>}
    <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a task" description={`Add work to ${project.name}. New tasks start in To do.`} size="lg">{membersQuery.isLoading ? <LoadingState compact label="Loading team members…" /> : membersQuery.isError ? <ErrorState message="Team members could not be loaded for assignment." onRetry={() => membersQuery.refetch()} /> : <TaskForm members={members} pending={createTask.isPending} onCancel={() => setCreateOpen(false)} onSubmit={(payload) => createTask.mutate(payload)} />}</Modal>
    <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit project" description="Update the project details." size="lg"><ProjectEditForm project={project} onCancel={() => setEditOpen(false)} pending={updateProject.isPending} onSubmit={(payload) => updateProject.mutate(payload)} /></Modal>
    <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this project?" description="This removes the project and its tasks permanently. This action cannot be undone." onConfirm={() => deleteProject.mutate()} confirming={deleteProject.isPending} />
    {taskId && <TaskDetailsDrawer taskId={taskId} project={project} members={members} role={role} onClose={closeTask} />}
  </>;
}

function ProjectTaskList({ tasks, onOpen }) {
  if (!tasks.length) return <section className="panel"><EmptyState icon={List} title="No matching tasks" description="Try changing the board filters." /></section>;
  return <div className="task-table-wrap"><table className="task-table"><thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Due date</th><th>Assignees</th><th /></tr></thead><tbody>{tasks.map((task) => <tr key={task.id}><td><button className="task-title-link" onClick={() => onOpen(task)}>{task.title}</button><small className="task-id">TSK-{task.id}</small></td><td><Badge value={task.status}>{STATUS_LABELS[task.status]}</Badge></td><td><Badge value={task.priority}>{task.priority}</Badge></td><td>{task.dueDate ? formatDate(task.dueDate) : '—'}</td><td><AvatarStack users={task.assignees || []} /></td><td><Button size="sm" variant="ghost" onClick={() => onOpen(task)}>Details</Button></td></tr>)}</tbody></table></div>;
}
