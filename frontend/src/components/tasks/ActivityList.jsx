import { Activity } from 'lucide-react';
import { formatDate, prettyEnum } from '../../utils/format';

export function ActivityLine({ item }) {
  return <div className="activity-item"><span className="activity-dot"><Activity size={11} /></span><span className="activity-copy"><strong>{prettyEnum(item.action)}</strong><small>{formatDate(item.createdAt, 'MMM d, h:mm a')}</small></span></div>;
}
