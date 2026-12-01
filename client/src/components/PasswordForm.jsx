import { useState } from 'react';
import { api } from '../api.js';
import Message from './Message.jsx';
import Panel from './Panel.jsx';

export default function PasswordForm() {
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState({ type: '', text: '' });

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      setMessage({ type: 'error', text: 'Fjalëkalimet nuk përputhen.' });
      return;
    }
    try {
      const result = await api.put('/auth/password', form);
      setMessage({ type: 'success', text: result.message });
      setForm(empty);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <Panel title="Ndrysho fjalëkalimin" className="panel-narrow">
      <Message type={message.type} text={message.text} />
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <label>Fjalëkalimi aktual *</label>
          <input type="password" value={form.currentPassword} onChange={(e) => update('currentPassword', e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Fjalëkalimi i ri *</label>
          <input type="password" value={form.newPassword} onChange={(e) => update('newPassword', e.target.value)} required />
          <small>Së paku 8 karaktere, me shkronja dhe numra.</small>
        </div>
        <div className="form-row">
          <label>Përsërit fjalëkalimin e ri *</label>
          <input type="password" value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} required />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary"><i className="fa fa-save"></i> Ruaj fjalëkalimin</button>
        </div>
      </form>
    </Panel>
  );
}
