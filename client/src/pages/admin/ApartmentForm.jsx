import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';

const EMPTY = {
  name: '', address: '', city: '', rooms: '', bathrooms: '', area: '',
  monthlyRent: '', description: '', status: 'AVAILABLE',
};

export default function ApartmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [occupied, setOccupied] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get('/apartments/' + id)
      .then(({ apartment }) => {
        setForm({
          name: apartment.name,
          address: apartment.address,
          city: apartment.city,
          rooms: apartment.rooms,
          bathrooms: apartment.bathrooms,
          area: Number(apartment.area),
          monthlyRent: Number(apartment.monthlyRent),
          description: apartment.description,
          status: apartment.status,
        });
        setOccupied(apartment.status === 'OCCUPIED');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.address || !form.city) {
      setError('Emri, adresa dhe qyteti janë fusha të detyrueshme.');
      return;
    }
    if (Number(form.monthlyRent) <= 0) {
      setError('Qiraja mujore duhet të jetë një shumë pozitive.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (id) {
        await api.put('/apartments/' + id, form);
        navigate('/admin/apartments/' + id);
      } else {
        const result = await api.post('/apartments', form);
        navigate('/admin/apartments/' + result.apartment.id);
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <>
      <h1 className="page-title">{id ? 'Ndrysho banesën' : 'Shto banesë'}</h1>
      <Panel title="Të dhënat e banesës">
        <Message text={error} />
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-row">
            <label>Emri ose numri i banesës *</label>
            <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Qyteti *</label>
            <input value={form.city} onChange={(e) => update('city', e.target.value)} required />
          </div>
          <div className="form-row full">
            <label>Adresa e plotë *</label>
            <input value={form.address} onChange={(e) => update('address', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Numri i dhomave *</label>
            <input type="number" min="1" value={form.rooms} onChange={(e) => update('rooms', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Numri i banjove *</label>
            <input type="number" min="1" value={form.bathrooms} onChange={(e) => update('bathrooms', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Sipërfaqja (m²) *</label>
            <input type="number" min="1" step="0.01" value={form.area} onChange={(e) => update('area', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Qiraja mujore (€) *</label>
            <input type="number" min="1" step="0.01" value={form.monthlyRent} onChange={(e) => update('monthlyRent', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Statusi</label>
            {occupied ? (
              <input value="E zënë (përcaktohet nga kontrata aktive)" disabled />
            ) : (
              <select value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="AVAILABLE">E lirë</option>
                <option value="MAINTENANCE">Në mirëmbajtje</option>
              </select>
            )}
          </div>
          <div className="form-row full">
            <label>Përshkrimi</label>
            <textarea rows="4" value={form.description} onChange={(e) => update('description', e.target.value)}></textarea>
          </div>
          <div className="form-actions full">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <i className="fa fa-save"></i> {saving ? 'Duke ruajtur...' : 'Ruaj'}
            </button>
            <Link to={id ? '/admin/apartments/' + id : '/admin/apartments'} className="btn btn-default">Anulo</Link>
          </div>
        </form>
        {!id && <p className="hint">Fotografitë mund të ngarkohen pasi të ruhet banesa.</p>}
      </Panel>
    </>
  );
}
