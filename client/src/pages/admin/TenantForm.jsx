import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';

const EMPTY = { firstName: '', lastName: '', email: '', phone: '', personalAddress: '', password: '' };

export default function TenantForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get('/tenants/' + id)
      .then(({ tenant }) => setForm({
        firstName: tenant.firstName,
        lastName: tenant.lastName,
        email: tenant.user.email,
        phone: tenant.phone,
        personalAddress: tenant.personalAddress,
        password: '',
      }))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.firstName || !form.lastName || !form.email || !form.phone) {
      setError('Ju lutem plotësoni të gjitha fushat e detyrueshme.');
      return;
    }
    if (!id && form.password.length < 8) {
      setError('Fjalëkalimi duhet të ketë së paku 8 karaktere, me shkronja dhe numra.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (id) {
        await api.put('/tenants/' + id, form);
        navigate('/admin/tenants/' + id);
      } else {
        const result = await api.post('/tenants', form);
        navigate('/admin/tenants/' + result.tenant.id);
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <>
      <h1 className="page-title">{id ? 'Ndrysho qiramarrësin' : 'Shto qiramarrës'}</h1>
      <Panel title="Të dhënat personale dhe llogaria">
        <Message text={error} />
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-row">
            <label>Emri *</label>
            <input value={form.firstName} onChange={(e) => update('firstName', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Mbiemri *</label>
            <input value={form.lastName} onChange={(e) => update('lastName', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Email-i (përdoret për hyrje) *</label>
            <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Numri i telefonit *</label>
            <input value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+383 44 123 456" required />
          </div>
          <div className="form-row full">
            <label>Adresa personale</label>
            <input value={form.personalAddress} onChange={(e) => update('personalAddress', e.target.value)} />
          </div>
          <div className="form-row">
            <label>{id ? 'Fjalëkalim i ri (opsional)' : 'Fjalëkalimi fillestar *'}</label>
            <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} autoComplete="new-password" />
            <small>Së paku 8 karaktere, me shkronja dhe numra.</small>
          </div>
          <div className="form-actions full">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <i className="fa fa-save"></i> {saving ? 'Duke ruajtur...' : 'Ruaj'}
            </button>
            <Link to={id ? '/admin/tenants/' + id : '/admin/tenants'} className="btn btn-default">Anulo</Link>
          </div>
        </form>
        {!id && <p className="hint">Pas regjistrimit, qiramarrësi mund t'i caktohet një banese përmes krijimit të kontratës.</p>}
      </Panel>
    </>
  );
}
