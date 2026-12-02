import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { formatMoney } from '../../format.js';

export default function ApartmentList() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') || '',
    status: params.get('status') || '',
    city: params.get('city') || '',
    sort: params.get('sort') || '',
    page: params.get('page') || 1,
  };
  const [search, setSearch] = useState(filters.search);
  const { data, error, loading } = useLoad('/apartments' + buildQuery(filters));

  function changeFilter(name, value) {
    setParams(buildQuery({ ...filters, [name]: value, page: name === 'page' ? value : '' }));
  }

  function handleSearch(e) {
    e.preventDefault();
    changeFilter('search', search);
  }

  return (
    <>
      <h1 className="page-title">Menaxhimi i banesave</h1>
      <Panel
        title="Lista e banesave"
        actions={<Link to="/admin/apartments/new" className="btn btn-primary btn-small"><i className="fa fa-plus"></i> Shto banesë</Link>}
      >
        <form className="filter-bar" onSubmit={handleSearch}>
          <input type="text" placeholder="Kërko sipas emrit ose adresës..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-default"><i className="fa fa-search"></i> Kërko</button>
          <select value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
            <option value="">Të gjitha statuset</option>
            <option value="AVAILABLE">E lirë</option>
            <option value="OCCUPIED">E zënë</option>
            <option value="MAINTENANCE">Në mirëmbajtje</option>
          </select>
          <select value={filters.city} onChange={(e) => changeFilter('city', e.target.value)}>
            <option value="">Të gjitha qytetet</option>
            {(data?.cities || []).map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
          <select value={filters.sort} onChange={(e) => changeFilter('sort', e.target.value)}>
            <option value="">Rendit sipas emrit</option>
            <option value="price_asc">Qiraja: nga më e ulëta</option>
            <option value="price_desc">Qiraja: nga më e larta</option>
          </select>
        </form>

        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>ID</th><th>Banesa</th><th>Adresa</th><th>Qyteti</th><th>Dhoma</th>
                  <th>Sipërfaqja</th><th className="right">Qiraja mujore</th><th>Statusi</th><th>Veprime</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id}</td>
                    <td><Link to={`/admin/apartments/${a.id}`}>{a.name}</Link></td>
                    <td>{a.address}</td>
                    <td>{a.city}</td>
                    <td>{a.rooms}</td>
                    <td>{Number(a.area)} m²</td>
                    <td className="right">{formatMoney(a.monthlyRent)}</td>
                    <td><StatusLabel type="apartment" value={a.status} /></td>
                    <td className="actions">
                      <Link to={`/admin/apartments/${a.id}`} title="Shiko"><i className="fa fa-eye"></i></Link>
                      <Link to={`/admin/apartments/${a.id}/edit`} title="Ndrysho"><i className="fa fa-edit"></i></Link>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="9" className="empty">Nuk u gjet asnjë banesë.</td></tr>}
              </tbody>
            </table>
            <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onChange={(p) => changeFilter('page', p)} />
          </>
        )}
      </Panel>
    </>
  );
}
