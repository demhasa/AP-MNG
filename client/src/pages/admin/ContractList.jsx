import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { formatDate, formatMoney } from '../../format.js';

export default function ContractList() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') || '',
    status: params.get('status') || '',
    filter: params.get('filter') || '',
    page: params.get('page') || 1,
  };
  const [search, setSearch] = useState(filters.search);
  const { data, error, loading } = useLoad('/contracts' + buildQuery(filters));

  function changeFilter(name, value) {
    setParams(buildQuery({ ...filters, [name]: value, page: name === 'page' ? value : '' }));
  }

  return (
    <>
      <h1 className="page-title">Kontratat e qirasë</h1>
      <Panel
        title="Lista e kontratave"
        actions={<Link to="/admin/contracts/new" className="btn btn-primary btn-small"><i className="fa fa-plus"></i> Krijo kontratë</Link>}
      >
        <div className="tabs">
          {[['', 'Të gjitha'], ['expiring', 'Skadojnë së shpejti'], ['expired', 'Të skaduara']].map(([value, label]) => (
            <button type="button" key={value} className={filters.filter === value ? 'active' : ''}
              onClick={() => setParams(buildQuery({ filter: value }))}>{label}</button>
          ))}
        </div>
        <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); changeFilter('search', search); }}>
          <input type="text" placeholder="Kërko sipas numrit, qiramarrësit ose banesës..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-default"><i className="fa fa-search"></i> Kërko</button>
          {!filters.filter && (
            <select value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
              <option value="">Të gjitha statuset</option>
              <option value="ACTIVE">Aktive</option>
              <option value="ENDED">E përfunduar</option>
              <option value="CANCELLED">E anuluar</option>
            </select>
          )}
        </form>

        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead>
                <tr><th>Nr. kontratës</th><th>Qiramarrësi</th><th>Banesa</th><th>Fillimi</th><th>Përfundimi</th><th className="right">Qiraja</th><th>Statusi</th><th>Veprime</th></tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c.id}>
                    <td><Link to={`/admin/contracts/${c.id}`}>{c.contractNumber}</Link></td>
                    <td><Link to={`/admin/tenants/${c.tenant.id}`}>{c.tenant.firstName} {c.tenant.lastName}</Link></td>
                    <td>{c.apartment.name}, {c.apartment.city}</td>
                    <td>{formatDate(c.startDate)}</td>
                    <td>
                      {formatDate(c.endDate)}
                      {c.isExpiring && <span className="label label-orange small-label">{c.daysLeft} ditë</span>}
                      {c.isExpired && <span className="label label-red small-label">Ka skaduar</span>}
                    </td>
                    <td className="right">{formatMoney(c.monthlyRent)}</td>
                    <td><StatusLabel type="contract" value={c.status} /></td>
                    <td className="actions">
                      <Link to={`/admin/contracts/${c.id}`} title="Shiko"><i className="fa fa-eye"></i></Link>
                      <Link to={`/admin/contracts/${c.id}/print`} title="Printo"><i className="fa fa-print"></i></Link>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="8" className="empty">Nuk u gjet asnjë kontratë.</td></tr>}
              </tbody>
            </table>
            <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onChange={(p) => changeFilter('page', p)} />
          </>
        )}
      </Panel>
    </>
  );
}
