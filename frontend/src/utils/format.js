import { format, formatDistanceToNow, isPast, parseISO, startOfDay } from 'date-fns';

export function initials(name = '') {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';
}

export function prettyEnum(value = '') {
  return value.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export function formatDate(value, pattern = 'MMM d, yyyy') {
  if (!value) return 'No date';
  try { return format(parseISO(value), pattern); } catch { return 'Invalid date'; }
}

export function relativeDate(value) {
  if (!value) return 'No date';
  try { return formatDistanceToNow(parseISO(value), { addSuffix: true }); } catch { return 'Unknown date'; }
}

export function isOverdue(task, now = new Date()) {
  if (!task?.dueDate || task.status === 'COMPLETED') return false;
  try { return isPast(startOfDay(parseISO(task.dueDate))) && parseISO(task.dueDate) < startOfDay(now); } catch { return false; }
}

export function getApiError(error) {
  const body = error?.response?.data;
  if (body?.errors && typeof body.errors === 'object') {
    const first = Object.values(body.errors).flat().find(Boolean);
    if (first) return String(first);
  }
  if (error?.response?.status === 409) return body?.message || 'This item changed elsewhere. Refresh it and review the latest version.';
  if (error?.response?.status === 403) return body?.message || 'You do not have permission to do that.';
  if (error?.response?.status === 404) return body?.message || 'This item could not be found.';
  if (error?.response?.status >= 500) return 'The server could not complete that request. Please try again.';
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the TaskSync server. Check your connection and try again.';
  return body?.message || error?.message || 'Something went wrong. Please try again.';
}

export function canManage(role) {
  return role === 'TEAM_OWNER' || role === 'TEAM_LEADER';
}
