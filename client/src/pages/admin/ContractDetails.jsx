import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import ObligationTable from '../../components/ObligationTable.jsx';
import { formatDate, formatMoney } from '../../format.js';

export default function ContractDetails() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad('/contracts/' + id);
  const [message, setMessage] = useState({ type: '', text: '' });

  if (loading && !data) return <Loading />;
  if (error) return <Message text={error} />;

  const { contract, obligations } = data;
  const totalBalance = obligations.reduce((s, o) => s + o.balance, 0);

  async function closeContract(action) {
    const question = action === 'end'
      ? 'A jeni të sigurt që dëshironi ta përfundoni këtë kontratë? Banesa do të shënohet si e lirë.'
      : 'A jeni të sigurt që dëshironi ta anuloni këtë kontratë? Detyrimet pa asnjë pagesë do të fshihen.';
    if (!window.confirm(question)) return;
    try {
      const result = await api.post(`/contracts/${id}/${action}`);
      setMessage({ type: 'success', text: result.message });
      reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <>
      <div className="breadcrumb"><Link to="/admin/contracts">Kontratat</Link> &raquo; {contract.contractNumber}</div>
      <h1 className="page-title">Kontrata {contract.contractNumber}</h1>
      <Message type={message.type} text={message.text} />
      {contract.isExpired && <Message text="Data e përfundimit të kësaj kontrate ka kaluar. Përfundoni ose zgjatni kontratën." />}

      <div className="toolbar">
        {contract.status === 'ACTIVE' && (
          <>
            <Link to={`/admin/contracts/${id}/edit`} className="btn btn-primary"><i className="fa fa-edit"></i> Ndrysho</Link>
            <button type="button" className="btn btn-default" onClick={() => closeContract('end')}><i className="fa fa-flag-checkered"></i> Përfundo kontratën</button>
            <button type="button" className="btn btn-danger" onClick={() => closeContract('cancel')}><i className="fa fa-ban"></i> Anulo kontratën</button>
          </>
        )}
        <Link to={`/admin/contracts/${id}/print`} className="btn btn-default"><i className="fa fa-print"></i> Printo kontratën</Link>
      </div>

      <div className="two-columns">
        <Panel title="Të dhënat e kontratës">
          <table className="details-table">
            <tbody>
              <tr><th>Numri i kontratës</th><td>{contract.contractNumber}</td></tr>
              <tr><th>Statusi</th><td><StatusLabel type="contract" value={contract.status} /></td></tr>
              <tr><th>Data e fillimit</th><td>{formatDate(contract.startDate)}</td></tr>
              <tr><th>Data e përfundimit</th><td>{formatDate(contract.endDate)}</td></tr>
              <tr><th>Qiraja mujore</th><td><strong>{formatMoney(contract.monthlyRent)}</strong></td></tr>
              <tr><th>Depozita</th><td>{formatMoney(contract.deposit)}</td></tr>
              <tr><th>Dita e pagesës</th><td>{contract.paymentDueDay} e çdo muaji</td></tr>
              <tr><th>Shënime</th><td>{contract.notes || '-'}</td></tr>
            </tbody>
          </table>
        </Panel>
        <Panel title="Qiramarrësi dhe banesa">
          <table className="details-table">
            <tbody>
              <tr><th>Qiramarrësi</th><td><Link to={`/admin/tenants/${contract.tenant.id}`}>{contract.tenant.firstName} {contract.tenant.lastName}</Link></td></tr>
              <tr><th>Email-i</th><td>{contract.tenant.user.email}</td></tr>
              <tr><th>Telefoni</th><td>{contract.tenant.phone}</td></tr>
              <tr><th>Banesa</th><td><Link to={`/admin/apartments/${contract.apartment.id}`}>{contract.apartment.name}</Link></td></tr>
              <tr><th>Adresa</th><td>{contract.apartment.address}, {contract.apartment.city}</td></tr>
              <tr><th>Borxhi i mbetur</th><td className={totalBalance > 0 ? 'text-red' : ''}>{formatMoney(totalBalance)}</td></tr>
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel title="Detyrimet mujore të kësaj kontrate">
        <ObligationTable obligations={obligations} linkToAdmin />
      </Panel>
    </>
  );
}
