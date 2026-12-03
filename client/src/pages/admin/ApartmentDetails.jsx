import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import PhotoGallery from '../../components/PhotoGallery.jsx';
import { formatDate, formatMoney } from '../../format.js';

export default function ApartmentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad('/apartments/' + id);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [uploading, setUploading] = useState(false);

  if (loading && !data) return <Loading />;
  if (error) return <Message text={error} />;

  const { apartment } = data;
  const activeContract = apartment.contracts.find((c) => c.status === 'ACTIVE');

  async function handleDelete() {
    if (!window.confirm(`A jeni të sigurt që dëshironi të fshini banesën "${apartment.name}"?`)) return;
    try {
      await api.delete('/apartments/' + id);
      navigate('/admin/apartments');
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleUpload(e) {
    const files = [...e.target.files];
    if (!files.length) return;
    setUploading(true);
    let uploaded = 0;
    try {
      // Photos are sent one by one to keep each request small
      for (const file of files) {
        const formData = new FormData();
        formData.append('photo', file);
        await api.post(`/apartments/${id}/images`, formData);
        uploaded++;
      }
      setMessage({ type: 'success', text: `U ngarkuan ${uploaded} fotografi.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
    reload();
    setUploading(false);
    e.target.value = '';
  }

  async function handleDeleteImage(imageId) {
    if (!window.confirm('A dëshironi ta fshini këtë fotografi?')) return;
    try {
      await api.delete(`/apartments/${id}/images/${imageId}`);
      reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <>
      <div className="breadcrumb"><Link to="/admin/apartments">Banesat</Link> &raquo; {apartment.name}</div>
      <h1 className="page-title">{apartment.name}</h1>
      <Message type={message.type} text={message.text} />

      <div className="toolbar">
        <Link to={`/admin/apartments/${id}/edit`} className="btn btn-primary"><i className="fa fa-edit"></i> Ndrysho</Link>
        {apartment.status === 'AVAILABLE' && (
          <Link to={`/admin/contracts/new?apartmentId=${id}`} className="btn btn-default"><i className="fa fa-user-plus"></i> Cakto qiramarrës</Link>
        )}
        <button type="button" className="btn btn-danger" onClick={handleDelete}><i className="fa fa-trash"></i> Fshi banesën</button>
      </div>

      <div className="two-columns">
        <Panel title="Informacioni i banesës">
          <table className="details-table">
            <tbody>
              <tr><th>ID</th><td>{apartment.id}</td></tr>
              <tr><th>Adresa</th><td>{apartment.address}</td></tr>
              <tr><th>Qyteti</th><td>{apartment.city}</td></tr>
              <tr><th>Dhoma / Banjo</th><td>{apartment.rooms} dhoma, {apartment.bathrooms} banjo</td></tr>
              <tr><th>Sipërfaqja</th><td>{Number(apartment.area)} m²</td></tr>
              <tr><th>Qiraja mujore</th><td><strong>{formatMoney(apartment.monthlyRent)}</strong></td></tr>
              <tr><th>Statusi</th><td><StatusLabel type="apartment" value={apartment.status} /></td></tr>
              <tr>
                <th>Qiramarrësi aktual</th>
                <td>
                  {activeContract
                    ? <Link to={`/admin/tenants/${activeContract.tenant.id}`}>{activeContract.tenant.firstName} {activeContract.tenant.lastName}</Link>
                    : '-'}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="description">{apartment.description || 'Nuk ka përshkrim.'}</p>
        </Panel>

        <Panel title="Fotografitë">
          <PhotoGallery images={apartment.images} onDelete={handleDeleteImage} />
          <div className="upload-row">
            <label className="btn btn-default">
              <i className="fa fa-upload"></i> {uploading ? 'Duke ngarkuar...' : 'Ngarko fotografi'}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={handleUpload} disabled={uploading} />
            </label>
            <small>JPG, PNG ose WEBP, maksimumi 4 MB secila.</small>
          </div>
        </Panel>
      </div>

      <Panel title="Historiku i kontratave">
        <table className="table">
          <thead>
            <tr><th>Nr. kontratës</th><th>Qiramarrësi</th><th>Fillimi</th><th>Përfundimi</th><th className="right">Qiraja</th><th>Statusi</th></tr>
          </thead>
          <tbody>
            {apartment.contracts.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/admin/contracts/${c.id}`}>{c.contractNumber}</Link></td>
                <td>{c.tenant.firstName} {c.tenant.lastName}</td>
                <td>{formatDate(c.startDate)}</td>
                <td>{formatDate(c.endDate)}</td>
                <td className="right">{formatMoney(c.monthlyRent)}</td>
                <td><StatusLabel type="contract" value={c.status} /></td>
              </tr>
            ))}
            {apartment.contracts.length === 0 && <tr><td colSpan="6" className="empty">Kjo banesë nuk ka kontrata.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
