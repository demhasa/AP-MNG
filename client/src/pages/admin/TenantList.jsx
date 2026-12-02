import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import { formatDate } from '../../format.js';

export default function TenantList() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') || '',
    status: params.get('status') || '',
    page: params.get('page') || 1,
  };
  const [search, setSearch] = useState(filters.search);
  const { data, error, loading } = useLoad('/tenants' + buildQuery(filters));

  function changeFilter(name, value) {
    setParams(buildQuery({ ...filters, [name]: value, page: name === 'page' ? value : '' }));
  }

  return (
    <>
      <h1 className="page-title">Menaxhimi i qiramarrësve</h1>
      <Panel
        title="Lista e qiramarrësve"
        actions={<Link to="/admin/tenants/new" className="btn btn-primary btn-small"><i className="fa fa-plus"></i> Shto qiramarrës</Link>}
      >
        <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); changeFilter('search', search); }}>
          <input type="text" placeholder="Kërko sipas emrit, email-it ose telefonit..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-default"><i className="fa fa-search"></i> Kërko</button>
          <select value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
            <option value="">Të gjitha llogaritë</option>
            <option value="active">Aktive</option>
            <option value="inactive">Të çaktivizuara</option>
          </select>
        </form>

        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead>
                <tr><th>Emri dhe mbiemri</th><th>Email-i</th><th>Telefoni</th><th>Banesa</th><th>Kontrata deri më</th><th>Llogaria</th><th>Veprime</th></tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t.id}>
                    <td><Link to={`/admin/tenants/${t.id}`}>{t.firstName} {t.lastName}</Link></td>
                    <td>{t.email}</td>
                    <td>{t.phone}</td>
                    <td>{t.activeContract ? t.activeContract.apartment.name : <span className="muted">Pa banesë</span>}</td>
                    <td>{t.activeContract ? formatDate(t.activeContract.endDate) : '-'}</td>
                    <td>{t.isActive ? <span className="label label-green">Aktive</span> : <span className="label label-grey">E çaktivizuar</span>}</td>
                    <td className="actions">
                      <Link to={`/admin/tenants/${t.id}`} title="Shiko"><i className="fa fa-eye"></i></Link>
                      <Link to={`/admin/tenants/${t.id}/edit`} title="Ndrysho"><i className="fa fa-edit"></i></Link>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="7" className="empty">Nuk u gjet asnjë qiramarrës.</td></tr>}
              </tbody>
            </table>
            <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onChange={(p) => changeFilter('page', p)} />
          </>
        )}
      </Panel>
    </>
  );
}
