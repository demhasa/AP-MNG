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

export default function TenantDetails() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad('/tenants/' + id);
  const [message, setMessage] = useState({ type: '', text: '' });

  if (loading && !data) return <Loading />;
  if (error) return <Message text={error} />;

  const { tenant, obligations } = data;
  const activeContract = tenant.contracts.find((c) => c.status === 'ACTIVE');
  const totalBalance = obligations.reduce((sum, o) => sum + o.balance, 0);

  async function toggleAccount() {
    const action = tenant.user.isActive ? 'deactivate' : 'activate';
    const question = tenant.user.isActive
      ? 'A jeni të sigurt që dëshironi ta çaktivizoni llogarinë e këtij qiramarrësi?'
      : 'A dëshironi ta aktivizoni përsëri llogarinë?';
    if (!window.confirm(question)) return;
    try {
      const result = await api.post(`/tenants/${id}/${action}`);
      setMessage({ type: 'success', text: result.message });
      reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <>
      <div className="breadcrumb"><Link to="/admin/tenants">Qiramarrësit</Link> &raquo; {tenant.firstName} {tenant.lastName}</div>
      <h1 className="page-title">{tenant.firstName} {tenant.lastName}</h1>
      <Message type={message.type} text={message.text} />

      <div className="toolbar">
        <Link to={`/admin/tenants/${id}/edit`} className="btn btn-primary"><i className="fa fa-edit"></i> Ndrysho</Link>
        {!activeContract && tenant.user.isActive && (
          <Link to={`/admin/contracts/new?tenantId=${id}`} className="btn btn-default"><i className="fa fa-home"></i> Cakto banesë</Link>
        )}
        <Link to={`/admin/payments?tenantId=${id}`} className="btn btn-default"><i className="fa fa-euro-sign"></i> Pagesat</Link>
        <button type="button" className={'btn ' + (tenant.user.isActive ? 'btn-danger' : 'btn-default')} onClick={toggleAccount}>
          <i className={'fa ' + (tenant.user.isActive ? 'fa-user-slash' : 'fa-user-check')}></i>
          {tenant.user.isActive ? ' Çaktivizo llogarinë' : ' Aktivizo llogarinë'}
        </button>
      </div>

      <div className="two-columns">
        <Panel title="Të dhënat personale">
          <table className="details-table">
            <tbody>
              <tr><th>Emri dhe mbiemri</th><td>{tenant.firstName} {tenant.lastName}</td></tr>
              <tr><th>Email-i</th><td>{tenant.user.email}</td></tr>
              <tr><th>Telefoni</th><td>{tenant.phone}</td></tr>
              <tr><th>Adresa personale</th><td>{tenant.personalAddress || '-'}</td></tr>
              <tr><th>Llogaria</th><td>{tenant.user.isActive ? <span className="label label-green">Aktive</span> : <span className="label label-grey">E çaktivizuar</span>}</td></tr>
              <tr><th>Regjistruar më</th><td>{formatDate(tenant.user.createdAt)}</td></tr>
            </tbody>
          </table>
        </Panel>

        <Panel title="Banesa dhe kontrata aktive">
          {activeContract ? (
            <table className="details-table">
              <tbody>
                <tr><th>Banesa</th><td><Link to={`/admin/apartments/${activeContract.apartment.id}`}>{activeContract.apartment.name}</Link></td></tr>
                <tr><th>Adresa</th><td>{activeContract.apartment.address}, {activeContract.apartment.city}</td></tr>
                <tr><th>Kontrata</th><td><Link to={`/admin/contracts/${activeContract.id}`}>{activeContract.contractNumber}</Link></td></tr>
                <tr><th>Fillimi i kontratës</th><td>{formatDate(activeContract.startDate)}</td></tr>
                <tr><th>Përfundimi i kontratës</th><td>{formatDate(activeContract.endDate)}</td></tr>
                <tr><th>Qiraja mujore</th><td><strong>{formatMoney(activeContract.monthlyRent)}</strong></td></tr>
                <tr><th>Borxhi i mbetur</th><td className={totalBalance > 0 ? 'text-red' : ''}>{formatMoney(totalBalance)}</td></tr>
              </tbody>
            </table>
          ) : (
            <p className="muted">Ky qiramarrës nuk ka kontratë aktive.</p>
          )}
        </Panel>
      </div>

      <Panel title="Historiku i pagesave">
        <ObligationTable obligations={obligations} linkToAdmin showApartment />
      </Panel>

      <div className="two-columns">
        <Panel title="Të gjitha kontratat">
          <table className="table">
            <thead><tr><th>Nr.</th><th>Banesa</th><th>Periudha</th><th>Statusi</th></tr></thead>
            <tbody>
              {tenant.contracts.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/admin/contracts/${c.id}`}>{c.contractNumber}</Link></td>
                  <td>{c.apartment.name}</td>
                  <td>{formatDate(c.startDate)} - {formatDate(c.endDate)}</td>
                  <td><StatusLabel type="contract" value={c.status} /></td>
                </tr>
              ))}
              {tenant.contracts.length === 0 && <tr><td colSpan="4" className="empty">Nuk ka kontrata.</td></tr>}
            </tbody>
          </table>
        </Panel>
        <Panel title="Kërkesat për mirëmbajtje">
          <table className="table">
            <thead><tr><th>Titulli</th><th>Data</th><th>Statusi</th></tr></thead>
            <tbody>
              {tenant.maintenanceRequests.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/admin/maintenance/${r.id}`}>{r.title}</Link></td>
                  <td>{formatDate(r.createdAt)}</td>
                  <td><StatusLabel type="maintenance" value={r.status} /></td>
                </tr>
              ))}
              {tenant.maintenanceRequests.length === 0 && <tr><td colSpan="3" className="empty">Nuk ka kërkesa.</td></tr>}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
