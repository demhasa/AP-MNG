import { Link } from 'react-router-dom';
import StatusLabel from './StatusLabel.jsx';
import { formatDate, formatMoney, formatPeriod } from '../format.js';

// Table of monthly rent obligations. "linkToAdmin" adds a link to the payment page.
export default function ObligationTable({ obligations, linkToAdmin = false, showApartment = false }) {
  return (
    <table className="table table-striped">
      <thead>
        <tr>
          <th>Muaji</th>
          {showApartment && <th>Banesa</th>}
          <th>Afati i pagesës</th>
          <th className="right">Detyrimi</th>
          <th className="right">Paguar</th>
          <th className="right">Mbetja</th>
          <th>Pagesa e fundit</th>
          <th>Statusi</th>
        </tr>
      </thead>
      <tbody>
        {obligations.map((o) => (
          <tr key={o.id}>
            <td>
              {linkToAdmin
                ? <Link to={`/admin/payments/${o.id}`}>{formatPeriod(o.month, o.year)}</Link>
                : formatPeriod(o.month, o.year)}
            </td>
            {showApartment && <td>{o.contract.apartment.name}</td>}
            <td>{formatDate(o.dueDate)}</td>
            <td className="right">{formatMoney(o.amountDue)}</td>
            <td className="right">{formatMoney(o.amountPaid)}</td>
            <td className={'right' + (o.balance > 0 ? ' text-red' : '')}>{formatMoney(o.balance)}</td>
            <td>{formatDate(o.lastPaymentDate)}</td>
            <td><StatusLabel type="payment" value={o.status} /></td>
          </tr>
        ))}
        {obligations.length === 0 && <tr><td colSpan="8" className="empty">Nuk ka detyrime të regjistruara.</td></tr>}
      </tbody>
    </table>
  );
}
