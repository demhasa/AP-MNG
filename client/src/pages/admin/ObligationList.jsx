import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, buildQuery } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { MONTHS, formatDate, formatMoney, formatPeriod } from '../../format.js';

const currentYear = new Date().getFullYear();
const YEARS = [currentYear + 1, currentYear, currentYear - 1, currentYear - 2];

export default function ObligationList() {
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') || '',
    status: params.get('status') || '',
    month: params.get('month') || '',
    year: params.get('year') || '',
    tenantId: params.get('tenantId') || '',
    apartmentId: params.get('apartmentId') || '',
    page: params.get('page') || 1,
  };
  const [search, setSearch] = useState(filters.search);
  const [generate, setGenerate] = useState({ month: new Date().getMonth() + 1, year: currentYear });
  const [message, setMessage] = useState({ type: '', text: '' });
  const { data, error, loading, reload } = useLoad('/payments/obligations' + buildQuery(filters));

  function changeFilter(name, value) {
    setParams(buildQuery({ ...filters, [name]: value, page: name === 'page' ? value : '' }));
  }

  async function handleGenerate(e) {
    e.preventDefault();
    if (!window.confirm(`Të gjenerohen detyrimet për ${formatPeriod(generate.month, generate.year)} nga kontratat aktive?`)) return;
    try {
      const result = await api.post('/payments/generate', generate);
      setMessage({ type: 'success', text: result.message });
      reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <>
      <h1 className="page-title">Menaxhimi i pagesave</h1>
      <Message type={message.type} text={message.text} />

      <Panel title="Gjenerimi i detyrimeve mujore">
        <form className="filter-bar" onSubmit={handleGenerate}>
          <span>Krijo detyrimet e qirasë për muajin:</span>
          <select value={generate.month} onChange={(e) => setGenerate({ ...generate, month: Number(e.target.value) })}>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
          <select value={generate.year} onChange={(e) => setGenerate({ ...generate, year: Number(e.target.value) })}>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button type="submit" className="btn btn-primary"><i className="fa fa-cogs"></i> Gjenero</button>
          <small>Çdo kontratë aktive merr vetëm një detyrim për muaj. Detyrimet ekzistuese nuk dyfishohen.</small>
        </form>
      </Panel>

      <Panel title="Detyrimet dhe statusi i pagesave" actions={<Link to="/admin/payments/history">Historiku i pagesave</Link>}>
        <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); changeFilter('search', search); }}>
          <input type="text" placeholder="Kërko qiramarrës, banesë ose kontratë..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-default"><i className="fa fa-search"></i> Kërko</button>
          <select value={filters.month} onChange={(e) => changeFilter('month', e.target.value)}>
            <option value="">Të gjithë muajt</option>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
          <select value={filters.year} onChange={(e) => changeFilter('year', e.target.value)}>
            <option value="">Të gjitha vitet</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
            <option value="">Të gjitha statuset</option>
            <option value="PAID">E paguar</option>
            <option value="PENDING">Në pritje</option>
            <option value="OVERDUE">E vonuar</option>
            <option value="PARTIAL">E paguar pjesërisht</option>
          </select>
          {(filters.tenantId || filters.apartmentId) && (
            <button type="button" className="btn btn-default" onClick={() => setParams('')}>Hiq filtrat</button>
          )}
        </form>

        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>ID</th><th>Qiramarrësi</th><th>Banesa</th><th>Muaji</th><th>Afati</th>
                  <th className="right">Detyrimi</th><th className="right">Paguar</th><th className="right">Mbetja</th><th>Statusi</th><th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td>{o.id}</td>
                    <td><Link to={`/admin/tenants/${o.contract.tenant.id}`}>{o.contract.tenant.firstName} {o.contract.tenant.lastName}</Link></td>
                    <td>{o.contract.apartment.name}</td>
                    <td>{formatPeriod(o.month, o.year)}</td>
                    <td>{formatDate(o.dueDate)}</td>
                    <td className="right">{formatMoney(o.amountDue)}</td>
                    <td className="right">{formatMoney(o.amountPaid)}</td>
                    <td className={'right' + (o.balance > 0 ? ' text-red' : '')}>{formatMoney(o.balance)}</td>
                    <td><StatusLabel type="payment" value={o.status} /></td>
                    <td>
                      <Link to={`/admin/payments/${o.id}`} className="btn btn-small btn-default">
                        {o.balance > 0 ? 'Regjistro pagesë' : 'Detajet'}
                      </Link>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="10" className="empty">Nuk u gjet asnjë detyrim.</td></tr>}
              </tbody>
              {data.items.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan="5">Gjithsej (sipas filtrave)</td>
                    <td className="right">{formatMoney(data.totals.amountDue)}</td>
                    <td className="right">{formatMoney(data.totals.amountPaid)}</td>
                    <td className="right">{formatMoney(data.totals.balance)}</td>
                    <td colSpan="2"></td>
                  </tr>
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
