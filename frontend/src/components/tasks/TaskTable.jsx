import { CalendarDays, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AvatarStack, Badge, EmptyState } from '../ui';
import { PRIORITY_LABELS, STATUS_LABELS } from '../../constants';
import { formatDate, isOverdue } from '../../utils/format';
import { useTaskStatus } from '../../hooks/useTaskStatus';

export default function TaskTable({ tasks = [], emptyTitle = 'No tasks yet', emptyDescription = 'Tasks will appear here when they are assigned.' }) {
  const navigate = useNavigate();
  const changeStatus = useTaskStatus();
  if (!tasks.length) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  function open(task) { navigate(`/projects/${task.projectId}`, { state: { taskId: task.id } }); }
  return <div className="task-table-wrap"><table className="task-table"><thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Due date</th><th>Assignees</th><th aria-label="Open task" /></tr></thead><tbody>{tasks.map((task) => <tr key={task.id}>
    <td><button className="task-title-link" onClick={() => open(task)}>{task.title}</button><small className="task-id">TSK-{task.id}</small></td>
    <td><select className="input select task-status-select" aria-label={`Status for ${task.title}`} value={task.status} disabled={changeStatus.isPending} onChange={(event) => changeStatus.mutate({ task, status: event.target.value })}>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td>
    <td><Badge value={task.priority}>{PRIORITY_LABELS[task.priority] || task.priority}</Badge></td>
    <td><span className={`task-due ${isOverdue(task) ? 'overdue' : ''}`}><CalendarDays size={13} />{formatDate(task.dueDate, 'MMM d')}</span></td>
    <td><AvatarStack users={task.assignees || []} /></td>
    <td><button className="icon-button" aria-label={`Open ${task.title}`} onClick={() => open(task)}><ChevronRight size={16} /></button></td>
  </tr>)}</tbody></table></div>;
}
