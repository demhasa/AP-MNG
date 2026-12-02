import { Link, useParams } from 'react-router-dom';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import RequestHistory from '../../components/RequestHistory.jsx';
import { formatDateTime } from '../../format.js';

export default function MyRequestDetails() {
  const { id } = useParams();
  const { data, error, loading } = useLoad('/portal/maintenance/' + id);

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;

  const { request } = data;

  return (
    <>
      <div className="breadcrumb"><Link to="/tenant/maintenance">Mirëmbajtja</Link> &raquo; Kërkesa #{request.id}</div>
      <h1 className="page-title">{request.title}</h1>
      <div className="two-columns">
        <Panel title="Detajet e kërkesës">
          <table className="details-table">
            <tbody>
              <tr><th>Banesa</th><td>{request.apartment.name}</td></tr>
              <tr><th>Data e raportimit</th><td>{formatDateTime(request.createdAt)}</td></tr>
              <tr><th>Prioriteti</th><td><StatusLabel type="priority" value={request.priority} /></td></tr>
              <tr><th>Statusi</th><td><StatusLabel type="maintenance" value={request.status} /></td></tr>
            </tbody>
          </table>
          <h3 className="sub-title">Përshkrimi</h3>
          <p className="description">{request.description}</p>
          {request.photoFileName && (
            <img className="request-photo" src={`/api/maintenance/${request.id}/photo`} alt="Fotografia e problemit" />
          )}
        </Panel>
        <Panel title="Ecuria dhe përgjigjet e administratorit">
          <RequestHistory request={request} />
        </Panel>
      </div>
    </>
  );
}
