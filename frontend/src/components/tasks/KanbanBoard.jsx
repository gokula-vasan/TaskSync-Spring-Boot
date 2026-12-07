import { useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { CalendarDays, GripVertical, MessageSquare, Plus } from 'lucide-react';
import { TASK_STATUSES, STATUS_LABELS, PRIORITY_LABELS } from '../../constants';
import { AvatarStack, Badge, IconButton } from '../ui';
import { formatDate, isOverdue } from '../../utils/format';

function TaskCard({ task, onOpen, canMove }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({ id: String(task.id), data: { task }, disabled: !canMove });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return <article ref={setNodeRef} style={style} className={`task-card ${isDragging ? 'dragging' : ''}`}>
    <div className="task-card-title"><button className="task-card-open" onClick={() => onOpen(task)}>{task.title}</button><small className="task-id">#{task.id}</small>{canMove && <button ref={setActivatorNodeRef} className="drag-handle" aria-label={`Move task ${task.title}`} title="Drag to change status; open task details for a keyboard-accessible status control" {...attributes} {...listeners}><GripVertical size={14} /></button>}</div>
    <div className="task-card-meta"><Badge value={task.priority}>{PRIORITY_LABELS[task.priority] || task.priority}</Badge><AvatarStack users={task.assignees || []} max={3} /></div>
    <div className="task-card-bottom"><span className={`task-due ${isOverdue(task) ? 'overdue' : ''}`}><CalendarDays size={12} />{task.dueDate ? formatDate(task.dueDate, 'MMM d') : 'No due date'}</span><span className="task-card-foot"><MessageSquare size={12} />Open</span></div>
  </article>;
}

function Column({ status, tasks, onOpen, canMove, canCreate, onCreate }) {
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { status } });
  return <section ref={setNodeRef} className={`kanban-column ${isOver ? 'drag-target' : ''}`} data-status={status} aria-label={`${STATUS_LABELS[status]} tasks`}>
    <header className="column-head"><span className={`status-indicator status-${status.toLowerCase()}`} /><strong>{STATUS_LABELS[status]}</strong><span className="column-count">{tasks.length}</span>{canCreate && status === 'TODO' && <IconButton className="column-add" label="Create task" onClick={onCreate}><Plus size={15} /></IconButton>}</header>
    <div className="column-list">{tasks.map((task) => <TaskCard key={task.id} task={task} onOpen={onOpen} canMove={canMove(task)} />)}{!tasks.length && <div className="column-empty">Drop a task here</div>}</div>
  </section>;
}

export default function KanbanBoard({ tasks = [], onOpen, canMove, canCreate, onCreate, onMove }) {
  const [active, setActive] = useState(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor));
  const activeTask = active?.data?.current?.task;
  return <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={({ active: item }) => setActive(item)} onDragCancel={() => setActive(null)} onDragEnd={({ active: item, over }) => { setActive(null); if (!over) return; const task = item.data.current?.task; const status = over.data.current?.status || over.id; if (task && TASK_STATUSES.includes(status) && task.status !== status) onMove(task, status); }}>
    <p className="sr-only" id="board-instructions">Drag tasks by their handle between status columns. To change status with the keyboard, open a task and use its status selector.</p>
    <div className="kanban-board" aria-describedby="board-instructions">{TASK_STATUSES.map((status) => <Column key={status} status={status} tasks={tasks.filter((task) => task.status === status)} onOpen={onOpen} canMove={canMove} canCreate={canCreate} onCreate={onCreate} />)}</div>
    <DragOverlay>{activeTask ? <div className="task-card drag-overlay-card"><div className="task-card-title"><strong>{activeTask.title}</strong></div><Badge value={activeTask.priority}>{PRIORITY_LABELS[activeTask.priority]}</Badge></div> : null}</DragOverlay>
  </DndContext>;
}
