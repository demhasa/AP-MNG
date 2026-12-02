import { useState } from 'react';
import { buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { LABELS, formatDate, formatMoney, formatPeriod } from '../../format.js';

const year = new Date().getFullYear();
const month = String(new Date().getMonth() + 1).padStart(2, '0');

export default function Reports() {
  const [period, setPeriod] = useState({ from: `${year}-01`, to: `${year}-${month}` });
  const [applied, setApplied] = useState(period);
  const { data, error, loading } = useLoad('/reports' + buildQuery(applied));

  const query = buildQuery(applied);

  return (
    <>
      <h1 className="page-title">Raportet dhe statistikat</h1>
      <Panel title="Periudha e raportit">
        <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); setApplied(period); }}>
          <label>Nga muaji:</label>
          <input type="month" value={period.from} onChange={(e) => setPeriod({ ...period, from: e.target.value })} required />
          <label>Deri në muajin:</label>
          <input type="month" value={period.to} onChange={(e) => setPeriod({ ...period, to: e.target.value })} required />
          <button type="submit" className="btn btn-primary"><i className="fa fa-filter"></i> Shfaq raportin</button>
          <a className="btn btn-default" href={'/api/reports/payments.csv' + query}><i className="fa fa-file-csv"></i> Eksporto pagesat (CSV)</a>
          <a className="btn btn-default" href={'/api/reports/tenants.csv' + query}><i className="fa fa-file-csv"></i> Eksporto qiramarrësit (CSV)</a>
        </form>
      </Panel>

      <Message text={error} />
      {loading ? <Loading /> : data && (
        <>
          <div className="stat-grid">
            <div className="stat-box stat-blue"><i className="fa fa-file-invoice"></i><div><div className="stat-value">{formatMoney(data.totals.expected)}</div><div className="stat-label">Të ardhurat e pritura</div></div></div>
            <div className="stat-box stat-green"><i className="fa fa-euro-sign"></i><div><div className="stat-value">{formatMoney(data.totals.collected)}</div><div className="stat-label">Të arkëtuara</div></div></div>
            <div className="stat-box stat-red"><i className="fa fa-exclamation-circle"></i><div><div className="stat-value">{formatMoney(data.totals.outstanding)}</div><div className="stat-label">Të papaguara</div></div></div>
          </div>

          <div className="two-columns">
            <Panel title="Të ardhurat mujore">
              <table className="table table-striped">
                <thead><tr><th>Muaji</th><th className="right">Të pritura</th><th className="right">Të arkëtuara</th><th className="right">Të papaguara</th></tr></thead>
                <tbody>
                  {data.monthly.map((m) => (
                    <tr key={`${m.year}-${m.month}`}>
                      <td>{formatPeriod(m.month, m.year)}</td>
                      <td className="right">{formatMoney(m.expected)}</td>
                      <td className="right">{formatMoney(m.collected)}</td>
                      <td className={'right' + (m.outstanding > 0 ? ' text-red' : '')}>{formatMoney(m.outstanding)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>

            <div>
              <Panel title="Të ardhurat vjetore (pagesat e pranuara)">
                <table className="table">
                  <thead><tr><th>Viti</th><th className="right">Numri i pagesave</th><th className="right">Shuma</th></tr></thead>
                  <tbody>
                    {data.annualIncome.map((y) => (
                      <tr key={y.year}><td>{y.year}</td><td className="right">{y.count}</td><td className="right">{formatMoney(y.total)}</td></tr>
                    ))}
                    {data.annualIncome.length === 0 && <tr><td colSpan="3" className="empty">Nuk ka të dhëna.</td></tr>}
                  </tbody>
                </table>
              </Panel>

              <Panel title="Zënia dhe disponueshmëria e banesave">
                <table className="details-table">
                  <tbody>
                    <tr><th>Banesa gjithsej</th><td>{data.occupancy.total}</td></tr>
                    <tr><th>E zëna</th><td>{data.occupancy.OCCUPIED}</td></tr>
                    <tr><th>E lira</th><td>{data.occupancy.AVAILABLE}</td></tr>
                    <tr><th>Në mirëmbajtje</th><td>{data.occupancy.MAINTENANCE}</td></tr>
                    <tr><th>Shkalla e zënies</th><td><strong>{data.occupancy.occupancyRate}%</strong></td></tr>
                  </tbody>
                </table>
                <div className="progress"><div style={{ width: data.occupancy.occupancyRate + '%' }}></div></div>
              </Panel>

              <Panel title="Kërkesat për mirëmbajtje në periudhë">
                <table className="details-table">
                  <tbody>
                    {Object.entries(LABELS.maintenance).map(([key, label]) => (
                      <tr key={key}><th>{label}</th><td>{data.maintenance.byStatus[key] || 0}</td></tr>
                    ))}
                    {Object.entries(LABELS.priority).map(([key, label]) => (
                      <tr key={key}><th>Prioriteti: {label}</th><td>{data.maintenance.byPriority[key] || 0}</td></tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            </div>
          </div>

          <Panel title="Pagesat sipas qiramarrësit">
            <table className="table table-striped">
              <thead><tr><th>Qiramarrësi</th><th>Banesa</th><th className="right">Detyrimi</th><th className="right">Paguar</th><th className="right">Borxhi</th><th className="right">Muaj me vonesë</th></tr></thead>
              <tbody>
                {data.byTenant.map((t) => (
                  <tr key={t.tenantId}>
                    <td>{t.name}</td>
                    <td>{t.apartment}</td>
                    <td className="right">{formatMoney(t.expected)}</td>
                    <td className="right">{formatMoney(t.paid)}</td>
                    <td className={'right' + (t.balance > 0 ? ' text-red' : '')}>{formatMoney(t.balance)}</td>
                    <td className="right">{t.overdueCount}</td>
                  </tr>
                ))}
                {data.byTenant.length === 0 && <tr><td colSpan="6" className="empty">Nuk ka të dhëna për këtë periudhë.</td></tr>}
              </tbody>
            </table>
          </Panel>

          <Panel title="Pagesat e papaguara në periudhë">
            <table className="table">
              <thead><tr><th>Qiramarrësi</th><th>Banesa</th><th>Muaji</th><th>Afati</th><th className="right">Borxhi</th><th>Statusi</th></tr></thead>
              <tbody>
                {data.outstanding.map((o) => (
                  <tr key={o.id}>
                    <td>{o.contract.tenant.firstName} {o.contract.tenant.lastName}</td>
                    <td>{o.contract.apartment.name}</td>
                    <td>{formatPeriod(o.month, o.year)}</td>
                    <td>{formatDate(o.dueDate)}</td>
                    <td className="right text-red">{formatMoney(o.balance)}</td>
                    <td><StatusLabel type="payment" value={o.status} /></td>
                  </tr>
                ))}
                {data.outstanding.length === 0 && <tr><td colSpan="6" className="empty">Të gjitha pagesat janë kryer.</td></tr>}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </>
  );
}
