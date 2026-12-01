import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Message from '../components/Message.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) {
      setError('Ju lutem plotësoni email-in dhe fjalëkalimin.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const user = await login(email, password);
      navigate(user.role === 'ADMIN' ? '/admin' : '/tenant');
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-header">
        <i className="fa fa-building"></i> Sistemi i Menaxhimit të Banesave dhe Qirave
      </div>
      <div className="login-box">
        <div className="panel-heading"><i className="fa fa-lock"></i> Identifikimi në sistem</div>
        <form className="panel-body" onSubmit={handleSubmit} noValidate>
          <Message text={error} />
          <div className="form-row">
            <label htmlFor="email">Email-i</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </div>
          <div className="form-row">
            <label htmlFor="password">Fjalëkalimi</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? 'Duke u identifikuar...' : 'Hyr në sistem'}
            </button>
          </div>
        </form>
      </div>
      <p className="login-note">Për qasje në llogari kontaktoni administratorin e ndërtesës.</p>
    </div>
  );
}
