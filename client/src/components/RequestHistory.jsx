import { LABELS, formatDateTime } from '../format.js';

// History of a maintenance request: status changes and administrator responses
export default function RequestHistory({ request }) {
  return (
    <ul className="history">
      <li>
        <span className="history-date">{formatDateTime(request.createdAt)}</span>
        <strong>Kërkesa u raportua</strong>
      </li>
      {request.updates.map((u) => (
        <li key={u.id}>
          <span className="history-date">{formatDateTime(u.createdAt)}</span>
          <strong>{u.user.role === 'ADMIN' ? 'Administratori' : `${u.user.tenant?.firstName} ${u.user.tenant?.lastName}`}</strong>
          {u.newStatus && (
            <span> ndryshoi statusin: {LABELS.maintenance[u.oldStatus]} &rarr; {LABELS.maintenance[u.newStatus]}</span>
          )}
          {u.message && <div className="history-message">{u.message}</div>}
        </li>
      ))}
    </ul>
  );
}
