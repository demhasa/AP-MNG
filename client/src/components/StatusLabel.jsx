import { LABELS } from '../format.js';

const COLORS = {
  AVAILABLE: 'green', OCCUPIED: 'blue', MAINTENANCE: 'orange',
  ACTIVE: 'green', ENDED: 'grey', CANCELLED: 'red',
  PAID: 'green', PENDING: 'grey', OVERDUE: 'red', PARTIAL: 'orange',
  LOW: 'grey', MEDIUM: 'blue', HIGH: 'orange', URGENT: 'red',
  REPORTED: 'red', IN_PROGRESS: 'orange', RESOLVED: 'green',
};

export default function StatusLabel({ type, value }) {
  return <span className={'label label-' + (COLORS[value] || 'grey')}>{LABELS[type][value] || value}</span>;
}
