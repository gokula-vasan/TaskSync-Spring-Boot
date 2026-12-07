import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { TASK_PRIORITIES, PRIORITY_LABELS } from '../../constants';
import { Button, Field, Input, Select, Textarea } from '../ui';

const schema = z.object({ title: z.string().trim().min(1, 'Task title is required').max(180), description: z.string().max(4000).optional(), priority: z.enum(TASK_PRIORITIES), dueDate: z.string().optional(), assigneeIds: z.array(z.string()).optional() });

export default function TaskForm({ members = [], onSubmit, onCancel, pending }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { title: '', description: '', priority: 'MEDIUM', dueDate: '', assigneeIds: [] } });
  return <form onSubmit={handleSubmit((values) => onSubmit({ title: values.title, description: values.description || null, priority: values.priority, dueDate: values.dueDate || null, assigneeIds: (values.assigneeIds || []).map(Number) }))}>
    <div className="form-grid"><Field label="Task title" required error={errors.title?.message} className="field-full"><Input autoFocus maxLength={180} placeholder="What needs to get done?" {...register('title')} /></Field><Field label="Priority"><Select {...register('priority')}>{TASK_PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>)}</Select></Field><Field label="Due date"><Input type="date" {...register('dueDate')} /></Field><Field label="Description" error={errors.description?.message} className="field-full"><Textarea maxLength={4000} placeholder="Add details or context…" {...register('description')} /></Field><Field label="Assignees" hint="Choose one or more current team members." className="field-full"><Select multiple size={Math.min(Math.max(members.length, 3), 7)} {...register('assigneeIds')}>{members.map((member) => <option key={member.userId} value={member.userId}>{member.name} · {member.role.replace('TEAM_', '')}</option>)}</Select></Field></div>
    <div className="form-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? 'Creating…' : 'Create task'}</Button></div>
  </form>;
}
