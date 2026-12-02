import { Link } from 'react-router-dom';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import ObligationTable from '../../components/ObligationTable.jsx';
import { formatDate, formatMoney, formatPeriod } from '../../format.js';

export default function TenantDashboard() {
  const { data, error, loading } = useLoad('/portal/dashboard');

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;

  const { tenant, contract, nextObligation, outstandingBalance, overdueCount } = data;

  return (
    <>
      <h1 className="page-title">Mirë se vini, {tenant.firstName} {tenant.lastName}</h1>

      {overdueCount > 0 && (
        <Message text={`Keni ${overdueCount === 1 ? 'një pagesë' : overdueCount + ' pagesa'} me vonesë. Borxhi i mbetur: ${formatMoney(outstandingBalance)}. Ju lutem kontaktoni administratorin.`} />
      )}

      <div className="toolbar">
        <Link to="/tenant/maintenance/new" className="btn btn-primary"><i className="fa fa-wrench"></i> Dërgo kërkesë për mirëmbajtje</Link>
      </div>

      {!contract ? (
        <Panel title="Banesa ime"><p className="muted">Aktualisht nuk keni një kontratë aktive qiraje.</p></Panel>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-box stat-blue"><i className="fa fa-building"></i><div><div className="stat-value">{contract.apartment.name}</div><div className="stat-label">{contract.apartment.address}, {contract.apartment.city}</div></div></div>
            <div className="stat-box stat-grey"><i className="fa fa-euro-sign"></i><div><div className="stat-value">{formatMoney(contract.monthlyRent)}</div><div className="stat-label">Qiraja mujore</div></div></div>
            <div className={'stat-box ' + (outstandingBalance > 0 ? 'stat-red' : 'stat-green')}><i className="fa fa-balance-scale"></i><div><div className="stat-value">{formatMoney(outstandingBalance)}</div><div className="stat-label">Borxhi i mbetur</div></div></div>
          </div>

          <div className="two-columns">
            <Panel title="Pagesa e radhës">
              {nextObligation ? (
                <table className="details-table">
                  <tbody>
                    <tr><th>Muaji</th><td>{formatPeriod(nextObligation.month, nextObligation.year)}</td></tr>
                    <tr><th>Afati i pagesës</th><td><strong>{formatDate(nextObligation.dueDate)}</strong></td></tr>
                    <tr><th>Shuma për pagesë</th><td>{formatMoney(nextObligation.balance)}</td></tr>
                    <tr><th>Statusi aktual</th><td><StatusLabel type="payment" value={nextObligation.status} /></td></tr>
                  </tbody>
                </table>
              ) : (
                <p className="muted"><i className="fa fa-check"></i> Të gjitha pagesat tuaja janë kryer. Afati i radhës: dita {contract.paymentDueDay} e muajit të ardhshëm.</p>
              )}
            </Panel>
            <Panel title="Kontrata aktive" actions={<Link to="/tenant/contract">Detajet</Link>}>
              <table className="details-table">
                <tbody>
                  <tr><th>Numri</th><td>{contract.contractNumber}</td></tr>
                  <tr><th>Periudha</th><td>{formatDate(contract.startDate)} - {formatDate(contract.endDate)}</td></tr>
                  <tr><th>Dita e pagesës</th><td>{contract.paymentDueDay} e çdo muaji</td></tr>
                </tbody>
              </table>
            </Panel>
          </div>
        </>
      )}

      <Panel title="Pagesat e fundit" actions={<Link to="/tenant/payments">Historiku i plotë</Link>}>
        <ObligationTable obligations={data.recentObligations} />
      </Panel>

      <Panel title="Kërkesat e mia për mirëmbajtje" actions={<Link to="/tenant/maintenance">Shiko të gjitha</Link>}>
        <table className="table">
          <thead><tr><th>Titulli</th><th>Data</th><th>Prioriteti</th><th>Statusi</th></tr></thead>
          <tbody>
            {data.recentRequests.map((r) => (
              <tr key={r.id}>
                <td><Link to={`/tenant/maintenance/${r.id}`}>{r.title}</Link></td>
                <td>{formatDate(r.createdAt)}</td>
                <td><StatusLabel type="priority" value={r.priority} /></td>
                <td><StatusLabel type="maintenance" value={r.status} /></td>
              </tr>
            ))}
            {data.recentRequests.length === 0 && <tr><td colSpan="4" className="empty">Nuk keni dërguar asnjë kërkesë.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
