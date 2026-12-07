import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck, ExternalLink, MessageSquare, UserRound, CircleDot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { notificationApi } from '../../api/notificationApi';
import { taskApi } from '../../api/taskApi';
import { queryKeys } from '../../constants';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { formatDate, getApiError, prettyEnum } from '../../utils/format';

function iconFor(type) {
  if (type?.includes('COMMENT')) return MessageSquare;
  if (type?.includes('ASSIGNED')) return UserRound;
  return Bell;
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notifications = useQuery({ queryKey: queryKeys.notifications, queryFn: notificationApi.list });
  const unread = useQuery({ queryKey: queryKeys.unread, queryFn: notificationApi.unreadCount });
  function refresh() { queryClient.invalidateQueries({ queryKey: queryKeys.notifications }); queryClient.invalidateQueries({ queryKey: queryKeys.unread }); }
  const markRead = useMutation({ mutationFn: notificationApi.markRead, onSuccess: refresh, onError: (error) => toast.error(getApiError(error)) });
  const markAll = useMutation({ mutationFn: notificationApi.markAllRead, onSuccess: (result) => { refresh(); toast.success(`${result.updated} notification${result.updated === 1 ? '' : 's'} marked as read`); }, onError: (error) => toast.error(getApiError(error)) });
  async function openResource(item) {
    if (!item.resourceId) return;
    try { const task = await taskApi.get(item.resourceId); navigate(`/projects/${task.projectId}`, { state: { taskId: task.id } }); }
    catch (error) { toast.error(getApiError(error)); }
  }
  if (notifications.isLoading) return <LoadingState />;
  if (notifications.isError) return <ErrorState message="Notifications could not be loaded." onRetry={() => notifications.refetch()} />;
  const items = notifications.data || [];
  return <>
    <PageHeader eyebrow="STAY IN THE LOOP" title="Notifications" description="Updates on assignments, task changes, comments and deadlines." actions={Boolean(unread.data?.count) && <Button variant="secondary" disabled={markAll.isPending} onClick={() => markAll.mutate()}><CheckCheck size={15} /> Mark all read</Button>} />
    <section className="panel"><div className="panel-heading"><div><h2>Inbox</h2><p>{unread.data?.count ?? 0} unread · notifications are stored in your account</p></div><Bell size={16} className="muted-icon" /></div>
      {items.length ? <div className="notification-list">{items.map((item) => { const Icon = iconFor(item.type); const isUnread = !item.readAt; return <article className={`notification-item ${isUnread ? 'unread' : ''}`} key={item.id}><span className="notification-symbol"><Icon size={15} /></span><div className="notification-body"><p>{item.message}</p><div className="notification-meta"><BadgeText type={item.type} /><time>{formatDate(item.createdAt, 'MMM d, yyyy · h:mm a')}</time></div></div><div className="notification-actions">{isUnread && <span className="unread-dot" aria-label="Unread" />}{item.resourceId && <button className="icon-button" title="Open task" aria-label="Open related task" onClick={() => openResource(item)}><ExternalLink size={14} /></button>}{isUnread && <button className="icon-button" title="Mark read" aria-label="Mark notification read" disabled={markRead.isPending} onClick={() => markRead.mutate(item.id)}><Check size={15} /></button>}</div></article>; })}</div> : <EmptyState icon={CircleDot} title="You’re all caught up" description="Task assignments, comments and deadline reminders will appear here." />}
    </section>
  </>;
}

function BadgeText({ type }) { return <span className="notification-type">{prettyEnum(type)}</span>; }
