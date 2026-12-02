import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { formatDate, formatMoney } from '../../format.js';

export default function MyContract() {
  const { data, error, loading } = useLoad('/portal/contracts');

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;

  const active = data.contracts.find((c) => c.status === 'ACTIVE');

  return (
    <>
      <h1 className="page-title">Kontrata e qirasë</h1>
      <Panel title="Kontrata aktive">
        {active ? (
          <table className="details-table">
            <tbody>
              <tr><th>Numri i kontratës</th><td>{active.contractNumber}</td></tr>
              <tr><th>Banesa</th><td>{active.apartment.name}, {active.apartment.address}, {active.apartment.city}</td></tr>
              <tr><th>Data e fillimit</th><td>{formatDate(active.startDate)}</td></tr>
              <tr><th>Data e përfundimit</th><td>{formatDate(active.endDate)}</td></tr>
              <tr><th>Qiraja mujore</th><td><strong>{formatMoney(active.monthlyRent)}</strong></td></tr>
              <tr><th>Depozita</th><td>{formatMoney(active.deposit)}</td></tr>
              <tr><th>Afati i pagesës</th><td>Dita {active.paymentDueDay} e çdo muaji</td></tr>
              <tr><th>Statusi</th><td><StatusLabel type="contract" value={active.status} /></td></tr>
            </tbody>
          </table>
        ) : (
          <p className="muted">Nuk keni kontratë aktive.</p>
        )}
      </Panel>

      <Panel title="Të gjitha kontratat">
        <table className="table">
          <thead><tr><th>Numri</th><th>Banesa</th><th>Fillimi</th><th>Përfundimi</th><th className="right">Qiraja</th><th>Statusi</th></tr></thead>
          <tbody>
            {data.contracts.map((c) => (
              <tr key={c.id}>
                <td>{c.contractNumber}</td>
                <td>{c.apartment.name}</td>
                <td>{formatDate(c.startDate)}</td>
                <td>{formatDate(c.endDate)}</td>
                <td className="right">{formatMoney(c.monthlyRent)}</td>
                <td><StatusLabel type="contract" value={c.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
