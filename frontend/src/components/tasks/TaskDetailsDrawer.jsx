import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, CalendarDays, Check, LoaderCircle, MessageSquare, Save, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { activityApi } from '../../api/activityApi';
import { taskApi } from '../../api/taskApi';
import { queryKeys, TASK_PRIORITIES, TASK_STATUSES, STATUS_LABELS, PRIORITY_LABELS, ROLE_LABELS } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Badge, Button, ConfirmDialog, ErrorState, IconButton, LoadingState, Select, Textarea } from '../ui';
import { canManage, formatDate, getApiError, isOverdue, prettyEnum, relativeDate } from '../../utils/format';

function ActivityLine({ item }) {
  return <div className="activity-item"><span className="activity-dot"><Activity size={11} /></span><span className="activity-copy"><strong>{prettyEnum(item.action)}</strong><small>{formatDate(item.createdAt, 'MMM d, h:mm a')}</small></span></div>;
}

export default function TaskDetailsDrawer({ taskId, project, members = [], role, onClose }) {
  const user = useAuth().user;
  const client = useQueryClient();
  const [draftInput, setDraftInput] = useState({ title: '', description: '', priority: 'MEDIUM', dueDate: '' });
  const [dirty, setDirty] = useState(false);
  const [baseVersion, setBaseVersion] = useState(null);
  const [selectedAssigneeInput, setSelectedAssigneeInput] = useState([]);
  const [assigneesDirty, setAssigneesDirty] = useState(false);
  const [assigneeBaseVersion, setAssigneeBaseVersion] = useState(null);
  const [commentBody, setCommentBody] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const taskQuery = useQuery({ queryKey: queryKeys.task(taskId), queryFn: () => taskApi.get(taskId), enabled: Boolean(taskId) });
  const task = taskQuery.data;
  const commentsQuery = useQuery({ queryKey: queryKeys.comments(taskId), queryFn: () => taskApi.comments(taskId), enabled: Boolean(task) });
  const activitiesQuery = useQuery({ queryKey: queryKeys.activities(taskId), queryFn: () => activityApi.byTask(taskId), enabled: Boolean(task) });
  const manager = canManage(role);
  const assigned = task?.assignees?.some((assignee) => String(assignee.id) === String(user?.id));
  const canEdit = manager || assigned;
  const serverDraft = task ? { title: task.title || '', description: task.description || '', priority: task.priority || 'MEDIUM', dueDate: task.dueDate || '' } : { title: '', description: '', priority: 'MEDIUM', dueDate: '' };
  const draft = dirty ? draftInput : serverDraft;
  const selectedAssignees = assigneesDirty ? selectedAssigneeInput : (task?.assignees || []).map((person) => String(person.id));
  const conflict = dirty && baseVersion !== null && task?.version !== baseVersion;
  const assigneeConflict = assigneesDirty && assigneeBaseVersion !== null && task?.version !== assigneeBaseVersion;

  function changeDraft(field, value) {
    if (!dirty) setBaseVersion(task.version);
    setDraftInput({ ...draft, [field]: value });
    setDirty(true);
  }

  useEffect(() => {
    const key = (event) => { if (event.key === 'Escape' && !confirm) onClose?.(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [confirm, onClose]);

  function updateCache(updated) {
    client.setQueryData(queryKeys.task(taskId), updated);
    client.invalidateQueries({ queryKey: queryKeys.tasks(project.id) });
    client.invalidateQueries({ queryKey: queryKeys.myTasks });
    client.invalidateQueries({ queryKey: queryKeys.dashboard });
    client.invalidateQueries({ queryKey: queryKeys.projects });
    client.invalidateQueries({ queryKey: queryKeys.projectAnalytics(project.id) });
  }

  const save = useMutation({
    mutationFn: () => taskApi.update(taskId, { ...draft, description: draft.description || null, dueDate: draft.dueDate || null, version: task.version }),
    onSuccess: (updated) => { updateCache(updated); setBaseVersion(updated.version); setDirty(false); toast.success('Task saved'); },
    onError: (error) => { if (error?.response?.status === 409) { client.invalidateQueries({ queryKey: queryKeys.task(taskId) }); toast.error('This task changed elsewhere. Your edits are still here; compare with the latest version before saving again.'); } else toast.error(getApiError(error)); },
  });
  const changeStatus = useMutation({
    mutationFn: (status) => taskApi.updateStatus(taskId, { status, version: task.version }),
    onSuccess: (updated) => { updateCache(updated); setBaseVersion(updated.version); toast.success('Status updated'); },
    onError: (error) => { client.invalidateQueries({ queryKey: queryKeys.task(taskId) }); toast.error(getApiError(error)); },
  });
  const assign = useMutation({
    mutationFn: () => taskApi.updateAssignees(taskId, { assigneeIds: selectedAssignees.map(Number), version: task.version }),
    onSuccess: (updated) => { updateCache(updated); setAssigneeBaseVersion(updated.version); setAssigneesDirty(false); toast.success('Assignees updated'); },
    onError: (error) => { client.invalidateQueries({ queryKey: queryKeys.task(taskId) }); toast.error(getApiError(error)); },
  });
  const addComment = useMutation({ mutationFn: () => taskApi.addComment(taskId, { body: commentBody.trim() }), onSuccess: () => { setCommentBody(''); client.invalidateQueries({ queryKey: queryKeys.comments(taskId) }); client.invalidateQueries({ queryKey: queryKeys.activities(taskId) }); client.invalidateQueries({ queryKey: queryKeys.notifications }); client.invalidateQueries({ queryKey: queryKeys.unread }); toast.success('Comment added'); }, onError: (error) => toast.error(getApiError(error)) });
  const editComment = useMutation({ mutationFn: ({ id, body }) => taskApi.updateComment(id, { body }), onSuccess: () => { setEditingComment(null); client.invalidateQueries({ queryKey: queryKeys.comments(taskId) }); client.invalidateQueries({ queryKey: queryKeys.activities(taskId) }); toast.success('Comment updated'); }, onError: (error) => toast.error(getApiError(error)) });
  const deleteComment = useMutation({ mutationFn: (id) => taskApi.removeComment(id), onSuccess: () => { setConfirm(null); client.invalidateQueries({ queryKey: queryKeys.comments(taskId) }); client.invalidateQueries({ queryKey: queryKeys.activities(taskId) }); toast.success('Comment deleted'); }, onError: (error) => toast.error(getApiError(error)) });
  const deleteTask = useMutation({ mutationFn: () => taskApi.remove(taskId), onSuccess: () => { client.removeQueries({ queryKey: queryKeys.task(taskId) }); client.invalidateQueries({ queryKey: queryKeys.tasks(project.id) }); client.invalidateQueries({ queryKey: queryKeys.myTasks }); client.invalidateQueries({ queryKey: queryKeys.dashboard }); client.invalidateQueries({ queryKey: queryKeys.projects }); setConfirm(null); toast.success('Task deleted'); onClose?.(); }, onError: (error) => toast.error(getApiError(error)) });

  if (!taskId) return null;
  return <><div className="task-drawer-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }} /><aside className="task-drawer" role="dialog" aria-modal="true" aria-label="Task details">
    <header className="drawer-head"><span>Task {task ? `#${task.id}` : ''} · {project.name}</span><span className="drawer-head-actions">{manager && task && <IconButton label="Delete task" onClick={() => setConfirm({ type: 'task' })}><Trash2 size={16} /></IconButton>}<IconButton label="Close task details" onClick={onClose}><X size={18} /></IconButton></span></header>
    {taskQuery.isLoading ? <LoadingState label="Loading task…" /> : taskQuery.isError ? <div className="drawer-body"><ErrorState message="Task details could not be loaded." onRetry={() => taskQuery.refetch()} /></div> : task ? <div className="drawer-body">
      {(conflict || assigneeConflict) && <div className="conflict-banner"><strong>Newer version available</strong><span>Your unsaved edits are preserved. Review the latest version, then save again with its current version.</span><Button variant="secondary" size="sm" onClick={async () => { const result = await taskQuery.refetch(); if (result.data) { setDraftInput({ title: result.data.title || '', description: result.data.description || '', priority: result.data.priority, dueDate: result.data.dueDate || '' }); setSelectedAssigneeInput((result.data.assignees || []).map((person) => String(person.id))); setBaseVersion(result.data.version); setAssigneeBaseVersion(result.data.version); setDirty(false); setAssigneesDirty(false); } }}>Load latest values</Button></div>}
      <input className="drawer-title" aria-label="Task title" maxLength={180} value={draft.title} disabled={!canEdit} onChange={(event) => changeDraft('title', event.target.value)} />
      <Textarea className="drawer-description" aria-label="Task description" maxLength={4000} placeholder="Add a description…" value={draft.description} disabled={!canEdit} onChange={(event) => changeDraft('description', event.target.value)} />
      <div className="drawer-meta-grid"><div className="drawer-meta-cell"><span>Status</span><Select aria-label="Task status" value={task.status} disabled={!canEdit || changeStatus.isPending} onChange={(event) => changeStatus.mutate(event.target.value)}>{TASK_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</Select></div><div className="drawer-meta-cell"><span>Priority</span><Select aria-label="Task priority" value={draft.priority} disabled={!canEdit} onChange={(event) => changeDraft('priority', event.target.value)}>{TASK_PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>)}</Select></div><div className="drawer-meta-cell"><span>Due date</span><input className="input" aria-label="Task due date" type="date" value={draft.dueDate} disabled={!canEdit} onChange={(event) => changeDraft('dueDate', event.target.value)} /></div><div className="drawer-meta-cell"><span>Created</span><small>{formatDate(task.createdAt, 'MMM d, yyyy')}</small></div>
        <div className="drawer-meta-cell assignees-cell"><span>Assignees</span>{manager ? <><Select aria-label="Task assignees" multiple size={Math.min(Math.max(members.length, 3), 6)} value={selectedAssignees} onChange={(event) => { if (!assigneesDirty) setAssigneeBaseVersion(task.version); setSelectedAssigneeInput(Array.from(event.target.selectedOptions, (option) => option.value)); setAssigneesDirty(true); }}>{members.map((member) => <option key={member.userId} value={member.userId}>{member.name} · {ROLE_LABELS[member.role]}</option>)}</Select><Button variant="secondary" size="sm" disabled={assign.isPending || assigneeConflict || selectedAssignees.length === 0 && task.assignees.length === 0} onClick={() => assign.mutate()}>{assign.isPending ? 'Saving…' : 'Save assignees'}</Button></> : <div className="assignee-display">{task.assignees?.length ? task.assignees.map((assignee) => <span key={assignee.id}><Avatar name={assignee.name} size="sm" />{assignee.name}</span>) : <small>Unassigned</small>}</div>}</div>
      </div>
      {dirty && <div className="save-row"><span>{conflict ? 'Resolve the version conflict before saving.' : 'You have unsaved changes.'}</span><Button size="sm" disabled={save.isPending || conflict || !draft.title.trim()} onClick={() => save.mutate()}>{save.isPending ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} Save task</Button></div>}
      {!canEdit && <p className="permission-note">You can view this task and comment. Ask a team owner or leader to change task fields.</p>}
      <section className="drawer-section"><div className="drawer-section-title"><span><MessageSquare size={14} /> Comments</span><span className="section-count">{commentsQuery.data?.length || 0}</span></div>
        {commentsQuery.isLoading ? <LoadingState compact label="Loading comments…" /> : commentsQuery.isError ? <ErrorState message="Comments could not be loaded." onRetry={() => commentsQuery.refetch()} /> : commentsQuery.data?.length ? commentsQuery.data.map((comment) => <div className="drawer-comment" key={comment.id}><Avatar name={comment.authorName} size="sm" /><div className="drawer-comment-main"><div className="drawer-comment-top"><strong>{comment.authorName}{comment.authorId === user?.id ? ' · you' : ''}</strong><time>{relativeDate(comment.createdAt)}</time></div>{editingComment?.id === comment.id ? <><Textarea aria-label="Edit comment" maxLength={4000} value={editingComment.body} onChange={(event) => setEditingComment({ ...editingComment, body: event.target.value })} /><div className="comment-edit-actions"><Button size="sm" onClick={() => editComment.mutate({ id: comment.id, body: editingComment.body.trim() })} disabled={editComment.isPending || !editingComment.body.trim()}><Check size={13} /> Save</Button><Button variant="ghost" size="sm" onClick={() => setEditingComment(null)}>Cancel</Button></div></> : <p className="drawer-comment-body">{comment.body}</p>}
          {comment.authorId === user?.id && editingComment?.id !== comment.id && <div className="comment-actions"><button onClick={() => setEditingComment({ id: comment.id, body: comment.body })}>Edit</button><button onClick={() => setConfirm({ type: 'comment', comment })}>Delete</button></div>}
        </div></div>) : <p className="muted-note">No comments yet. Start the conversation.</p>}
        <form className="comment-form" onSubmit={(event) => { event.preventDefault(); if (commentBody.trim()) addComment.mutate(); }}><Textarea aria-label="Add a comment" maxLength={4000} placeholder="Write a comment…" value={commentBody} onChange={(event) => setCommentBody(event.target.value)} /><Button type="submit" disabled={addComment.isPending || !commentBody.trim()}>{addComment.isPending ? <LoaderCircle className="spin" size={14} /> : 'Send'}</Button></form>
      </section>
      <section className="drawer-section"><div className="drawer-section-title"><span><Activity size={14} /> Activity</span></div>{activitiesQuery.isLoading ? <LoadingState compact /> : activitiesQuery.isError ? <ErrorState message="Task activity could not be loaded." onRetry={() => activitiesQuery.refetch()} /> : activitiesQuery.data?.length ? activitiesQuery.data.map((item) => <ActivityLine key={item.id} item={item} />) : <p className="muted-note">No activity recorded yet.</p>}</section>
      <div className="task-created-meta"><CalendarDays size={13} /> Last updated {formatDate(task.updatedAt, 'MMM d, yyyy h:mm a')}{isOverdue(task) && <Badge value="URGENT">Overdue</Badge>}</div>
    </div> : null}
  </aside>
  <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm?.type === 'task' ? 'Delete this task?' : 'Delete comment?'} description={confirm?.type === 'task' ? 'This removes the task and its comments permanently.' : 'This comment will be removed from the task.'} onConfirm={() => confirm?.type === 'task' ? deleteTask.mutate() : deleteComment.mutate(confirm.comment.id)} confirming={deleteTask.isPending || deleteComment.isPending} />
  </>;
}
