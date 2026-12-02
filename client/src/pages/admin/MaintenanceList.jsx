import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { formatDate } from '../../format.js';

export default function MaintenanceList() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') || '',
    status: params.get('status') || '',
    priority: params.get('priority') || '',
    page: params.get('page') || 1,
  };
  const [search, setSearch] = useState(filters.search);
  const { data, error, loading } = useLoad('/maintenance' + buildQuery(filters));

  function changeFilter(name, value) {
    setParams(buildQuery({ ...filters, [name]: value, page: name === 'page' ? value : '' }));
  }

  return (
    <>
      <h1 className="page-title">Kërkesat për mirëmbajtje</h1>
      <Panel title="Lista e kërkesave">
        <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); changeFilter('search', search); }}>
          <input type="text" placeholder="Kërko sipas titullit, banesës ose mbiemrit..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-default"><i className="fa fa-search"></i> Kërko</button>
          <select value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
            <option value="">Të gjitha statuset</option>
            <option value="OPEN">Të hapura (të pazgjidhura)</option>
            <option value="REPORTED">Raportuar</option>
            <option value="IN_PROGRESS">Në proces</option>
            <option value="RESOLVED">E zgjidhur</option>
          </select>
          <select value={filters.priority} onChange={(e) => changeFilter('priority', e.target.value)}>
            <option value="">Të gjitha prioritetet</option>
            <option value="LOW">E ulët</option>
            <option value="MEDIUM">Mesatare</option>
            <option value="HIGH">E lartë</option>
            <option value="URGENT">Urgjente</option>
          </select>
        </form>

        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead>
                <tr><th>ID</th><th>Titulli</th><th>Banesa</th><th>Qiramarrësi</th><th>Data e raportimit</th><th>Prioriteti</th><th>Statusi</th></tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td><Link to={`/admin/maintenance/${r.id}`}>{r.title}</Link></td>
                    <td>{r.apartment.name}</td>
                    <td>{r.tenant.firstName} {r.tenant.lastName}</td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td><StatusLabel type="priority" value={r.priority} /></td>
                    <td><StatusLabel type="maintenance" value={r.status} /></td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="7" className="empty">Nuk u gjet asnjë kërkesë.</td></tr>}
              </tbody>
            </table>
            <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onChange={(p) => changeFilter('page', p)} />
          </>
        )}
      </Panel>
    </>
  );
}
