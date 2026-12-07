import { describe, expect, it } from 'vitest';
import { canManage, formatDate, getApiError, initials, isOverdue, prettyEnum } from './format';

describe('frontend contract helpers', () => {
  it('maps server validation and conflict responses to useful messages', () => {
    expect(getApiError({ response: { status: 400, data: { message: 'Invalid input', errors: { name: ['Name is required'] } } } })).toBe('Name is required');
    expect(getApiError({ response: { status: 409, data: { message: 'Task version is stale' } } })).toBe('Task version is stale');
    expect(getApiError({ response: { status: 403 } })).toMatch(/permission/i);
  });

  it('formats supported enum/date shapes and task deadlines safely', () => {
    expect(initials('  Ada Lovelace ')).toBe('AL');
    expect(prettyEnum('TASK_STATUS_CHANGED')).toBe('Task Status Changed');
    expect(formatDate(null)).toBe('No date');
    expect(isOverdue({ status: 'TODO', dueDate: '2020-01-01' })).toBe(true);
    expect(isOverdue({ status: 'COMPLETED', dueDate: '2020-01-01' })).toBe(false);
  });

  it('recognizes only owner and leader project-management roles', () => {
    expect(canManage('TEAM_OWNER')).toBe(true);
    expect(canManage('TEAM_LEADER')).toBe(true);
    expect(canManage('TEAM_MEMBER')).toBe(false);
  });
});
