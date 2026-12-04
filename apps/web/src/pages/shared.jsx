import { AlertCircle, CheckCircle2, CircleDashed, Clock3, XCircle } from 'lucide-react';

const statusInfo = {
  Submitted: { icon: CircleDashed, className: 'submitted' },
  'Under Review': { icon: Clock3, className: 'review' },
  Assigned: { icon: CircleDashed, className: 'assigned' },
  'In Progress': { icon: AlertCircle, className: 'progress' },
  Resolved: { icon: CheckCircle2, className: 'resolved' },
  Rejected: { icon: XCircle, className: 'rejected' },
};

export function StatusBadge({ status }) {
  const config = statusInfo[status] || statusInfo.Submitted;
  const Icon = config.icon;
  return <span className={`status-badge ${config.className}`}><Icon size={12} />{status || 'Submitted'}</span>;
}

export const statusList = Object.keys(statusInfo);
