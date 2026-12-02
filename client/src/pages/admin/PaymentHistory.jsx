import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import { LABELS, MONTHS, formatDate, formatMoney, formatPeriod } from '../../format.js';

const currentYear = new Date().getFullYear();

export default function PaymentHistory() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') || '',
    month: params.get('month') || '',
    year: params.get('year') || '',
    method: params.get('method') || '',
    page: params.get('page') || 1,
  };
  const [search, setSearch] = useState(filters.search);
  const { data, error, loading } = useLoad('/payments/transactions' + buildQuery(filters));

  function changeFilter(name, value) {
    setParams(buildQuery({ ...filters, [name]: value, page: name === 'page' ? value : '' }));
  }

  return (
    <>
      <h1 className="page-title">Historiku i pagesave</h1>
      <Panel title="Të gjitha pagesat e pranuara">
        <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); changeFilter('search', search); }}>
          <input type="text" placeholder="Kërko qiramarrës, banesë ose kontratë..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-default"><i className="fa fa-search"></i> Kërko</button>
          <select value={filters.year} onChange={(e) => changeFilter('year', e.target.value)}>
            <option value="">Të gjitha vitet</option>
            {[currentYear, currentYear - 1, currentYear - 2].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select value={filters.month} onChange={(e) => changeFilter('month', e.target.value)} disabled={!filters.year}>
            <option value="">Të gjithë muajt</option>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
          <select value={filters.method} onChange={(e) => changeFilter('method', e.target.value)}>
            <option value="">Të gjitha mënyrat</option>
            {Object.entries(LABELS.method).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </form>

        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead>
                <tr><th>ID</th><th>Data e pagesës</th><th>Qiramarrësi</th><th>Banesa</th><th>Për muajin</th><th>Mënyra</th><th className="right">Shuma</th></tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{formatDate(p.paymentDate)}</td>
                    <td>{p.obligation.contract.tenant.firstName} {p.obligation.contract.tenant.lastName}</td>
                    <td>{p.obligation.contract.apartment.name}</td>
                    <td><Link to={`/admin/payments/${p.obligation.id}`}>{formatPeriod(p.obligation.month, p.obligation.year)}</Link></td>
                    <td>{LABELS.method[p.method]}</td>
                    <td className="right">{formatMoney(p.amount)}</td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="7" className="empty">Nuk u gjet asnjë pagesë.</td></tr>}
              </tbody>
              {data.items.length > 0 && (
                <tfoot>
                  <tr><td colSpan="6">Shuma totale (sipas filtrave)</td><td className="right">{formatMoney(data.totalAmount)}</td></tr>
                </tfoot>
              )}
            </table>
            <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onChange={(p) => changeFilter('page', p)} />
          </>
        )}
      </Panel>
    </>
  );
}
