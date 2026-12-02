import { Link } from 'react-router-dom';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Legend, Tooltip } from 'chart.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { MONTHS, formatDate, formatMoney, formatPeriod } from '../../format.js';

ChartJS.register(BarElement, CategoryScale, LinearScale, Legend, Tooltip);

function StatBox({ icon, label, value, color, link }) {
  return (
    <Link to={link} className={'stat-box stat-' + color}>
      <i className={'fa ' + icon}></i>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { data, error, loading } = useLoad('/dashboard');

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;

  const { stats, chart } = data;

  const chartData = {
    labels: chart.map((m) => MONTHS[m.month - 1].slice(0, 3) + ' ' + String(m.year).slice(2)),
    datasets: [
      { label: 'Të pritura', data: chart.map((m) => m.expected), backgroundColor: '#a9bfd6' },
      { label: 'Të arkëtuara', data: chart.map((m) => m.collected), backgroundColor: '#2b5797' },
    ],
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { position: 'bottom' },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatMoney(ctx.raw)}` } },
    },
    scales: { y: { beginAtZero: true, ticks: { callback: (v) => v + ' €' } } },
  };

  return (
    <>
      <h1 className="page-title">Paneli kryesor</h1>

      <div className="stat-grid">
        <StatBox icon="fa-building" label="Numri total i banesave" value={stats.totalApartments} color="blue" link="/admin/apartments" />
        <StatBox icon="fa-door-closed" label="Banesat e zëna" value={stats.occupiedApartments} color="blue" link="/admin/apartments?status=OCCUPIED" />
        <StatBox icon="fa-door-open" label="Banesat e lira" value={stats.availableApartments} color="green" link="/admin/apartments?status=AVAILABLE" />
        <StatBox icon="fa-tools" label="Banesat në mirëmbajtje" value={stats.maintenanceApartments} color="orange" link="/admin/apartments?status=MAINTENANCE" />
        <StatBox icon="fa-users" label="Numri total i qiramarrësve" value={stats.totalTenants} color="grey" link="/admin/tenants" />
        <StatBox icon="fa-euro-sign" label="Të ardhurat mujore të pritshme" value={formatMoney(stats.expectedMonthlyIncome)} color="green" link="/admin/reports" />
        <StatBox icon="fa-check" label={`Pagesat e kryera këtë muaj (${formatMoney(stats.collectedThisMonth)})`} value={stats.paymentsThisMonth} color="green" link="/admin/payments/history" />
        <StatBox icon="fa-exclamation-circle" label={`Pagesat e vonuara (${formatMoney(stats.overdueAmount)})`} value={stats.overduePayments} color="red" link="/admin/payments?status=OVERDUE" />
        <StatBox icon="fa-wrench" label="Kërkesat e hapura për mirëmbajtje" value={stats.openMaintenance} color="orange" link="/admin/maintenance?status=OPEN" />
      </div>

      <Panel title="Të ardhurat mujore (12 muajt e fundit)">
        <div className="chart-box">
          <Bar data={chartData} options={chartOptions} />
        </div>
      </Panel>

      <div className="two-columns">
        <Panel title="Pagesat e fundit" actions={<Link to="/admin/payments/history">Shiko të gjitha</Link>}>
          <table className="table">
            <thead>
              <tr><th>Data</th><th>Qiramarrësi</th><th>Muaji</th><th className="right">Shuma</th></tr>
            </thead>
            <tbody>
              {data.recentPayments.map((p) => (
                <tr key={p.id}>
                  <td>{formatDate(p.paymentDate)}</td>
                  <td>{p.obligation.contract.tenant.firstName} {p.obligation.contract.tenant.lastName}</td>
                  <td>{formatPeriod(p.obligation.month, p.obligation.year)}</td>
                  <td className="right">{formatMoney(p.amount)}</td>
                </tr>
              ))}
              {data.recentPayments.length === 0 && <tr><td colSpan="4" className="empty">Nuk ka pagesa.</td></tr>}
            </tbody>
          </table>
        </Panel>

        <Panel title="Pagesat e vonuara" actions={<Link to="/admin/payments?status=OVERDUE">Shiko të gjitha</Link>}>
          <table className="table">
            <thead>
              <tr><th>Qiramarrësi</th><th>Banesa</th><th>Afati</th><th className="right">Borxhi</th></tr>
            </thead>
            <tbody>
              {data.overdue.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/admin/payments/${o.id}`}>{o.contract.tenant.firstName} {o.contract.tenant.lastName}</Link></td>
                  <td>{o.contract.apartment.name}</td>
                  <td>{formatDate(o.dueDate)}</td>
                  <td className="right text-red">{formatMoney(o.balance)}</td>
                </tr>
              ))}
              {data.overdue.length === 0 && <tr><td colSpan="4" className="empty">Nuk ka pagesa të vonuara.</td></tr>}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="two-columns">
        <Panel title="Kërkesat e fundit për mirëmbajtje" actions={<Link to="/admin/maintenance">Shiko të gjitha</Link>}>
          <table className="table">
            <thead>
              <tr><th>Titulli</th><th>Banesa</th><th>Prioriteti</th><th>Statusi</th></tr>
            </thead>
            <tbody>
              {data.recentRequests.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/admin/maintenance/${r.id}`}>{r.title}</Link></td>
                  <td>{r.apartment.name}</td>
                  <td><StatusLabel type="priority" value={r.priority} /></td>
                  <td><StatusLabel type="maintenance" value={r.status} /></td>
                </tr>
              ))}
              {data.recentRequests.length === 0 && <tr><td colSpan="4" className="empty">Nuk ka kërkesa.</td></tr>}
            </tbody>
          </table>
        </Panel>

        <Panel title="Kontratat që skadojnë së shpejti (30 ditë)" actions={<Link to="/admin/contracts?filter=expiring">Shiko të gjitha</Link>}>
          <table className="table">
            <thead>
              <tr><th>Nr. kontratës</th><th>Qiramarrësi</th><th>Banesa</th><th>Skadon më</th></tr>
            </thead>
            <tbody>
              {data.expiringContracts.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/admin/contracts/${c.id}`}>{c.contractNumber}</Link></td>
                  <td>{c.tenant.firstName} {c.tenant.lastName}</td>
                  <td>{c.apartment.name}</td>
                  <td>{formatDate(c.endDate)}</td>
                </tr>
              ))}
              {data.expiringContracts.length === 0 && <tr><td colSpan="4" className="empty">Asnjë kontratë nuk skadon së shpejti.</td></tr>}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
