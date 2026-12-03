import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import RequestHistory from '../../components/RequestHistory.jsx';
import { LABELS, formatDateTime } from '../../format.js';

export default function MaintenanceDetails() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad('/maintenance/' + id);
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  if (loading && !data) return <Loading />;
  if (error) return <Message text={error} />;

  const { request } = data;
  const current = form || { status: request.status, priority: request.priority, message: '' };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const result = await api.post(`/maintenance/${id}/updates`, current);
      setMessage({ type: 'success', text: result.message });
      setForm(null);
      reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <>
      <div className="breadcrumb"><Link to="/admin/maintenance">Mirëmbajtja</Link> &raquo; Kërkesa #{request.id}</div>
      <h1 className="page-title">{request.title}</h1>
      <Message type={message.type} text={message.text} />

      <div className="two-columns">
        <Panel title="Detajet e kërkesës">
          <table className="details-table">
            <tbody>
              <tr><th>ID e kërkesës</th><td>{request.id}</td></tr>
              <tr><th>Qiramarrësi</th><td><Link to={`/admin/tenants/${request.tenant.id}`}>{request.tenant.firstName} {request.tenant.lastName}</Link> ({request.tenant.phone})</td></tr>
              <tr><th>Banesa</th><td><Link to={`/admin/apartments/${request.apartment.id}`}>{request.apartment.name}</Link>, {request.apartment.address}, {request.apartment.city}</td></tr>
              <tr><th>Data e raportimit</th><td>{formatDateTime(request.createdAt)}</td></tr>
              <tr><th>Prioriteti</th><td><StatusLabel type="priority" value={request.priority} /></td></tr>
              <tr><th>Statusi</th><td><StatusLabel type="maintenance" value={request.status} /></td></tr>
              {request.resolvedAt && <tr><th>Zgjidhur më</th><td>{formatDateTime(request.resolvedAt)}</td></tr>}
            </tbody>
          </table>
          <h3 className="sub-title">Përshkrimi</h3>
          <p className="description">{request.description}</p>
          {request.photoMimeType && (
            <a href={`/api/maintenance/${request.id}/photo`} target="_blank" rel="noreferrer">
              <img className="request-photo" src={`/api/maintenance/${request.id}/photo`} alt="Fotografia e problemit" />
            </a>
          )}
        </Panel>

        <Panel title="Përditëso kërkesën">
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <label>Statusi</label>
              <select value={current.status} onChange={(e) => setForm({ ...current, status: e.target.value })}>
                {Object.entries(LABELS.maintenance).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-row">
              <label>Prioriteti</label>
              <select value={current.priority} onChange={(e) => setForm({ ...current, priority: e.target.value })}>
                {Object.entries(LABELS.priority).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-row">
              <label>Përgjigja e administratorit</label>
              <textarea rows="4" value={current.message} onChange={(e) => setForm({ ...current, message: e.target.value })}
                placeholder="P.sh. Teknikët do të vijnë nesër në ora 10:00."></textarea>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary"><i className="fa fa-save"></i> Ruaj ndryshimet</button>
            </div>
          </form>
        </Panel>
      </div>

      <Panel title="Historiku i kërkesës">
        <RequestHistory request={request} />
      </Panel>
    </>
  );
}
