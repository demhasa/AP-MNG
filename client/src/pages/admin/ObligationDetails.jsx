import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import StatusLabel from '../../components/StatusLabel.jsx';
import { LABELS, formatDate, formatMoney, formatPeriod, todayInput } from '../../format.js';

export default function ObligationDetails() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad('/payments/obligations/' + id);
  const [form, setForm] = useState({ amount: '', paymentDate: todayInput(), method: 'BANK_TRANSFER', note: '' });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <Loading />;
  if (error) return <Message text={error} />;

  const { obligation } = data;
  const { contract } = obligation;

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setMessage({ type: 'error', text: 'Shuma e paguar duhet të jetë pozitive.' });
      return;
    }
    if (amount > obligation.balance) {
      setMessage({ type: 'error', text: `Shuma nuk mund të jetë më e madhe se borxhi i mbetur (${formatMoney(obligation.balance)}).` });
      return;
    }
    setSaving(true);
    try {
      const result = await api.post(`/payments/obligations/${id}/payments`, form);
      setMessage({ type: 'success', text: result.message });
      setForm({ ...form, amount: '', note: '' });
      await reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
    setSaving(false);
  }

  return (
    <>
      <div className="breadcrumb"><Link to="/admin/payments">Pagesat</Link> &raquo; Detyrimi #{obligation.id}</div>
      <h1 className="page-title">Qiraja e muajit {formatPeriod(obligation.month, obligation.year)}</h1>
      <Message type={message.type} text={message.text} />

      <div className="two-columns">
        <Panel title="Detyrimi mujor">
          <table className="details-table">
            <tbody>
              <tr><th>Qiramarrësi</th><td><Link to={`/admin/tenants/${contract.tenant.id}`}>{contract.tenant.firstName} {contract.tenant.lastName}</Link></td></tr>
              <tr><th>Banesa</th><td><Link to={`/admin/apartments/${contract.apartment.id}`}>{contract.apartment.name}</Link></td></tr>
              <tr><th>Kontrata</th><td><Link to={`/admin/contracts/${contract.id}`}>{contract.contractNumber}</Link></td></tr>
              <tr><th>Muaji</th><td>{formatPeriod(obligation.month, obligation.year)}</td></tr>
              <tr><th>Afati i pagesës</th><td>{formatDate(obligation.dueDate)}</td></tr>
              <tr><th>Shuma e detyruar</th><td>{formatMoney(obligation.amountDue)}</td></tr>
              <tr><th>Shuma e paguar</th><td>{formatMoney(obligation.amountPaid)}</td></tr>
              <tr><th>Borxhi i mbetur</th><td className={obligation.balance > 0 ? 'text-red' : ''}><strong>{formatMoney(obligation.balance)}</strong></td></tr>
              <tr><th>Statusi</th><td><StatusLabel type="payment" value={obligation.status} /></td></tr>
            </tbody>
          </table>
        </Panel>

        <Panel title="Regjistro pagesë">
          {obligation.balance <= 0 ? (
            <p className="muted"><i className="fa fa-check"></i> Ky detyrim është paguar plotësisht.</p>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <label>Shuma e paguar (€) *</label>
                <input type="number" min="0.01" step="0.01" max={obligation.balance} value={form.amount} onChange={(e) => update('amount', e.target.value)} required />
                <small>
                  Borxhi i mbetur: {formatMoney(obligation.balance)}{' '}
                  <button type="button" className="link-button" onClick={() => update('amount', obligation.balance)}>Paguaj të gjithë shumën</button>
                </small>
              </div>
              <div className="form-row">
                <label>Data e pagesës *</label>
                <input type="date" max={todayInput()} value={form.paymentDate} onChange={(e) => update('paymentDate', e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Mënyra e pagesës *</label>
                <select value={form.method} onChange={(e) => update('method', e.target.value)}>
                  {Object.entries(LABELS.method).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Shënim</label>
                <input value={form.note} onChange={(e) => update('note', e.target.value)} />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}><i className="fa fa-save"></i> {saving ? 'Duke ruajtur...' : 'Regjistro pagesën'}</button>
              </div>
            </form>
          )}
        </Panel>
      </div>

      <Panel title="Pagesat e regjistruara për këtë muaj">
        <table className="table">
          <thead><tr><th>ID</th><th>Data e pagesës</th><th>Mënyra</th><th className="right">Shuma</th><th>Shënim</th><th>Regjistruar nga</th></tr></thead>
          <tbody>
            {obligation.payments.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{formatDate(p.paymentDate)}</td>
                <td>{LABELS.method[p.method]}</td>
                <td className="right">{formatMoney(p.amount)}</td>
                <td>{p.note || '-'}</td>
                <td>{p.recordedBy ? p.recordedBy.email : '-'}</td>
              </tr>
            ))}
            {obligation.payments.length === 0 && <tr><td colSpan="6" className="empty">Ende nuk ka pagesa për këtë muaj.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
