import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import { LABELS } from '../../format.js';

export default function NewRequest() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM' });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Titulli është i detyrueshëm.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Përshkrimi duhet të ketë së paku 10 karaktere.');
      return;
    }
    if (photo && photo.size > 5 * 1024 * 1024) {
      setError('Fotografia është shumë e madhe (maksimumi 5 MB).');
      return;
    }

    const formData = new FormData();
    formData.append('title', form.title);
    formData.append('description', form.description);
    formData.append('priority', form.priority);
    if (photo) formData.append('photo', photo);

    setSending(true);
    setError('');
    try {
      const result = await api.post('/portal/maintenance', formData);
      navigate('/tenant/maintenance/' + result.request.id);
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  }

  return (
    <>
      <h1 className="page-title">Kërkesë e re për mirëmbajtje</h1>
      <Panel title="Përshkruani problemin" className="panel-narrow">
        <Message text={error} />
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label>Titulli *</label>
            <input value={form.title} maxLength="150" onChange={(e) => update('title', e.target.value)} placeholder="P.sh. Ngrohja nuk funksionon" required />
          </div>
          <div className="form-row">
            <label>Përshkrimi *</label>
            <textarea rows="5" value={form.description} onChange={(e) => update('description', e.target.value)}
              placeholder="Përshkruani problemin, ku ndodhet dhe që kur ekziston." required></textarea>
          </div>
          <div className="form-row">
            <label>Prioriteti</label>
            <select value={form.priority} onChange={(e) => update('priority', e.target.value)}>
              {Object.entries(LABELS.priority).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label>Fotografia (opsionale)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files[0] || null)} />
            <small>JPG, PNG ose WEBP, maksimumi 5 MB.</small>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={sending}>
              <i className="fa fa-paper-plane"></i> {sending ? 'Duke dërguar...' : 'Dërgo kërkesën'}
            </button>
            <Link to="/tenant/maintenance" className="btn btn-default">Anulo</Link>
          </div>
        </form>
      </Panel>
    </>
  );
}
