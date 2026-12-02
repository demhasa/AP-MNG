import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import ObligationTable from '../../components/ObligationTable.jsx';
import { formatMoney } from '../../format.js';

export default function MyPayments() {
  const { data, error, loading } = useLoad('/portal/payments');

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;

  const totalPaid = data.obligations.reduce((s, o) => s + o.amountPaid, 0);
  const totalBalance = data.obligations.reduce((s, o) => s + o.balance, 0);

  return (
    <>
      <h1 className="page-title">Historiku i pagesave</h1>
      <div className="stat-grid">
        <div className="stat-box stat-green"><i className="fa fa-check"></i><div><div className="stat-value">{formatMoney(totalPaid)}</div><div className="stat-label">Gjithsej e paguar</div></div></div>
        <div className={'stat-box ' + (totalBalance > 0 ? 'stat-red' : 'stat-green')}><i className="fa fa-balance-scale"></i><div><div className="stat-value">{formatMoney(totalBalance)}</div><div className="stat-label">Borxhi i mbetur</div></div></div>
      </div>
      <Panel title="Të gjitha detyrimet mujore">
        <ObligationTable obligations={data.obligations} showApartment />
        <p className="hint">Pagesat regjistrohen nga administratori pas pranimit të tyre (në dorë, me transfertë bankare ose kartë).</p>
      </Panel>
    </>
  );
}
