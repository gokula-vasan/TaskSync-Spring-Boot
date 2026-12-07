import { useEffect } from 'react';
import { AlertCircle, Check, LoaderCircle, Search, X } from 'lucide-react';
import { initials } from '../../utils/format';

const tones = {
  TODO: 'badge-slate', IN_PROGRESS: 'badge-blue', IN_REVIEW: 'badge-amber', COMPLETED: 'badge-green',
  LOW: 'badge-slate', MEDIUM: 'badge-blue', HIGH: 'badge-orange', URGENT: 'badge-red',
  PLANNED: 'badge-slate', ON_HOLD: 'badge-amber', TEAM_OWNER: 'badge-violet', TEAM_LEADER: 'badge-blue', TEAM_MEMBER: 'badge-slate',
};

export function Button({ children, variant = 'primary', size = 'md', className = '', type = 'button', ...props }) {
  return <button type={type} className={`button button-${variant} button-${size} ${className}`} {...props}>{children}</button>;
}

export function IconButton({ label, children, className = '', ...props }) {
  return <button type="button" aria-label={label} title={label} className={`icon-button ${className}`} {...props}>{children}</button>;
}

export function Badge({ value, children, className = '' }) {
  return <span className={`badge ${tones[value] || 'badge-slate'} ${className}`}>{children ?? value}</span>;
}

export function Avatar({ name, size = 'md', className = '' }) {
  return <span aria-label={name || 'User'} title={name || 'User'} className={`avatar avatar-${size} ${className}`}>{initials(name)}</span>;
}

export function AvatarStack({ users = [], max = 4 }) {
  const visible = users.slice(0, max);
  return <span className="avatar-stack">{visible.map((user) => <Avatar key={user.id} name={user.name} size="sm" />)}{users.length > max && <span className="avatar avatar-sm avatar-more">+{users.length - max}</span>}</span>;
}

export function Field({ label, error, hint, required, className = '', children }) {
  return <label className={`field ${className}`}>
    <span className="field-label">{label}{required && <span className="required-mark"> *</span>}</span>
    {children}
    {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
  </label>;
}

export function Input({ className = '', ...props }) { return <input className={`input ${className}`} {...props} />; }
export function Textarea({ className = '', ...props }) { return <textarea className={`input textarea ${className}`} {...props} />; }
export function Select({ className = '', children, ...props }) { return <select className={`input select ${className}`} {...props}>{children}</select>; }

export function PageHeader({ eyebrow, title, description, actions, children }) {
  return <div className="page-header">
    <div className="page-heading">{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}{children}</div>
    {actions && <div className="page-actions">{actions}</div>}
  </div>;
}

export function EmptyState({ icon: Icon = Search, title, description, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={21} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function LoadingState({ label = 'Loading your workspace…', compact = false }) {
  return <div className={`loading-state ${compact ? 'loading-compact' : ''}`} role="status"><LoaderCircle className="spin" size={20} /><span>{label}</span></div>;
}

export function ErrorState({ message = 'We could not load this view.', onRetry }) {
  return <div className="error-state"><AlertCircle size={20} /><div><strong>Something went wrong</strong><p>{message}</p>{onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}</div></div>;
}

export function StatCard({ label, value, detail, icon: Icon, accent = 'indigo' }) {
  return <article className={`stat-card stat-${accent}`}><div className="stat-top"><span>{label}</span>{Icon && <span className="stat-icon"><Icon size={18} /></span>}</div><div className="stat-value">{value ?? '—'}</div>{detail && <div className="stat-detail">{detail}</div>}</article>;
}

export function ProgressBar({ value = 0, label }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  return <div className="progress-wrap" aria-label={label || `${safe}% complete`}><div className="progress-track"><span style={{ width: `${safe}%` }} /></div><span className="progress-value">{safe}%</span></div>;
}

export function Modal({ open, onClose, title, description, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
    <section className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <header className="modal-head"><div><h2 id="dialog-title">{title}</h2>{description && <p>{description}</p>}</div><IconButton label="Close dialog" onClick={onClose}><X size={18} /></IconButton></header>
      <div className="modal-content">{children}</div>
    </section>
  </div>;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirming }) {
  return <Modal open={open} onClose={onClose} title={title} description={description} size="sm">
    <div className="dialog-actions"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={onConfirm} disabled={confirming}>{confirming ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Confirm</Button></div>
  </Modal>;
}
