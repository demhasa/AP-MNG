import { Link, useSearchParams } from 'react-router-dom';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Pagination from '../../components/Pagination.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { formatDate } from '../../format.js';

export default function MyRequests() {
  const [params, setParams] = useSearchParams();
  const page = params.get('page') || 1;
  const { data, error, loading } = useLoad('/portal/maintenance?page=' + page);

  return (
    <>
      <h1 className="page-title">Kërkesat e mia për mirëmbajtje</h1>
      <Panel
        title="Lista e kërkesave"
        actions={<Link to="/tenant/maintenance/new" className="btn btn-primary btn-small"><i className="fa fa-plus"></i> Kërkesë e re</Link>}
      >
        <Message text={error} />
        {loading ? <Loading /> : data && (
          <>
            <table className="table table-striped">
              <thead><tr><th>ID</th><th>Titulli</th><th>Banesa</th><th>Data e raportimit</th><th>Prioriteti</th><th>Statusi</th></tr></thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td><Link to={`/tenant/maintenance/${r.id}`}>{r.title}</Link></td>
                    <td>{r.apartment.name}</td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td><StatusLabel type="priority" value={r.priority} /></td>
                    <td><StatusLabel type="maintenance" value={r.status} /></td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan="6" className="empty">Nuk keni dërguar asnjë kërkesë.</td></tr>}
              </tbody>
            </table>
            <Pagination page={data.page} total={data.total} pageSize={data.pageSize} onChange={(p) => setParams('?page=' + p)} />
          </>
        )}
      </Panel>
    </>
  );
}
