import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import { formatMoney, toInputDate, todayInput } from '../../format.js';

function oneYearLater(dateText) {
  const date = new Date(dateText + 'T00:00:00Z');
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export default function ContractForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    tenantId: params.get('tenantId') || '',
    apartmentId: params.get('apartmentId') || '',
    startDate: todayInput(),
    endDate: oneYearLater(todayInput()),
    monthlyRent: '',
    deposit: '',
    paymentDueDay: 5,
    notes: '',
  });
  const [contractInfo, setContractInfo] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      api.get('/contracts/' + id)
        .then(({ contract }) => {
          setContractInfo(contract);
          setForm({
            startDate: toInputDate(contract.startDate),
            endDate: toInputDate(contract.endDate),
            monthlyRent: Number(contract.monthlyRent),
            deposit: Number(contract.deposit),
            paymentDueDay: contract.paymentDueDay,
            notes: contract.notes,
          });
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      Promise.all([api.get('/tenants/options'), api.get('/apartments/options?available=1')])
        .then(([t, a]) => {
          setTenants(t.items);
          setApartments(a.items);
          const preselected = a.items.find((ap) => String(ap.id) === params.get('apartmentId'));
          if (preselected) {
            setForm((f) => ({ ...f, monthlyRent: Number(preselected.monthlyRent), deposit: Number(preselected.monthlyRent) }));
          }
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [id, params]);

  function update(field, value) {
    const next = { ...form, [field]: value };
    // Suggest the apartment's rent when an apartment is selected
    if (field === 'apartmentId') {
      const apartment = apartments.find((a) => String(a.id) === value);
      if (apartment) {
        next.monthlyRent = Number(apartment.monthlyRent);
        next.deposit = Number(apartment.monthlyRent);
      }
    }
    setForm(next);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!id && (!form.tenantId || !form.apartmentId)) {
      setError('Zgjidhni qiramarrësin dhe banesën.');
      return;
    }
    if (form.endDate <= form.startDate) {
      setError('Data e përfundimit duhet të jetë pas datës së fillimit.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (id) {
        await api.put('/contracts/' + id, form);
        navigate('/admin/contracts/' + id);
      } else {
        const result = await api.post('/contracts', form);
        navigate('/admin/contracts/' + result.contract.id);
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <>
      <h1 className="page-title">{id ? 'Ndrysho kontratën ' + (contractInfo?.contractNumber || '') : 'Krijo kontratë të re'}</h1>
      <Panel title="Kushtet e kontratës">
        <Message text={error} />
        <form onSubmit={handleSubmit} className="form-grid">
          {id && contractInfo ? (
            <>
              <div className="form-row">
                <label>Qiramarrësi</label>
                <input value={`${contractInfo.tenant.firstName} ${contractInfo.tenant.lastName}`} disabled />
              </div>
              <div className="form-row">
                <label>Banesa</label>
                <input value={contractInfo.apartment.name} disabled />
              </div>
            </>
          ) : (
            <>
              <div className="form-row">
                <label>Qiramarrësi *</label>
                <select value={form.tenantId} onChange={(e) => update('tenantId', e.target.value)} required>
                  <option value="">-- Zgjidhni qiramarrësin --</option>
                  {tenants.map((t) => <option key={t.id} value={t.id}>{t.lastName} {t.firstName}</option>)}
                </select>
                <small>Shfaqen vetëm qiramarrësit aktivë pa kontratë aktive.</small>
              </div>
              <div className="form-row">
                <label>Banesa *</label>
                <select value={form.apartmentId} onChange={(e) => update('apartmentId', e.target.value)} required>
                  <option value="">-- Zgjidhni banesën --</option>
                  {apartments.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}, {a.city} ({formatMoney(a.monthlyRent)})</option>
                  ))}
                </select>
                <small>Shfaqen vetëm banesat e lira.</small>
              </div>
            </>
          )}
          <div className="form-row">
            <label>Data e fillimit *</label>
            <input type="date" value={form.startDate} onChange={(e) => update('startDate', e.target.value)} disabled={Boolean(id)} required />
          </div>
          <div className="form-row">
            <label>Data e përfundimit *</label>
            <input type="date" value={form.endDate} onChange={(e) => update('endDate', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Qiraja mujore (€) *</label>
            <input type="number" min="1" step="0.01" value={form.monthlyRent} onChange={(e) => update('monthlyRent', e.target.value)} required />
            {id && <small>Qiraja e re vlen për muajt që gjenerohen pas ndryshimit.</small>}
          </div>
          <div className="form-row">
            <label>Depozita (€)</label>
            <input type="number" min="0" step="0.01" value={form.deposit} onChange={(e) => update('deposit', e.target.value)} />
          </div>
          <div className="form-row">
            <label>Dita e pagesës në muaj *</label>
            <input type="number" min="1" max="31" value={form.paymentDueDay} onChange={(e) => update('paymentDueDay', e.target.value)} required />
          </div>
          <div className="form-row full">
            <label>Shënime</label>
            <textarea rows="3" value={form.notes} onChange={(e) => update('notes', e.target.value)}></textarea>
          </div>
          <div className="form-actions full">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <i className="fa fa-save"></i> {saving ? 'Duke ruajtur...' : 'Ruaj kontratën'}
            </button>
            <Link to={id ? '/admin/contracts/' + id : '/admin/contracts'} className="btn btn-default">Anulo</Link>
          </div>
        </form>
        {!id && <p className="hint">Pas ruajtjes, banesa shënohet si "E zënë" dhe krijohen detyrimet mujore nga muaji i fillimit deri në muajin aktual.</p>}
      </Panel>
    </>
  );
}
