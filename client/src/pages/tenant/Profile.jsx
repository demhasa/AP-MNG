import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import PasswordForm from '../../components/PasswordForm.jsx';

export default function Profile() {
  const [tenant, setTenant] = useState(null);
  const [form, setForm] = useState({ phone: '', personalAddress: '' });
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    api.get('/portal/profile')
      .then((data) => {
        setTenant(data.tenant);
        setForm({ phone: data.tenant.phone, personalAddress: data.tenant.personalAddress });
      })
      .catch((err) => setMessage({ type: 'error', text: err.message }));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const result = await api.put('/portal/profile', form);
      setMessage({ type: 'success', text: result.message });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  if (!tenant) return message.text ? <Message text={message.text} /> : <Loading />;

  return (
    <>
      <h1 className="page-title">Profili im</h1>
      <Panel title="Të dhënat personale" className="panel-narrow">
        <Message type={message.type} text={message.text} />
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label>Emri dhe mbiemri</label>
            <input value={`${tenant.firstName} ${tenant.lastName}`} disabled />
          </div>
          <div className="form-row">
            <label>Email-i</label>
            <input value={tenant.user.email} disabled />
            <small>Për ndryshimin e emrit ose email-it kontaktoni administratorin.</small>
          </div>
          <div className="form-row">
            <label>Numri i telefonit *</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <div className="form-row">
            <label>Adresa personale</label>
            <input value={form.personalAddress} onChange={(e) => setForm({ ...form, personalAddress: e.target.value })} />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary"><i className="fa fa-save"></i> Ruaj ndryshimet</button>
          </div>
        </form>
      </Panel>
      <PasswordForm />
    </>
  );
}
