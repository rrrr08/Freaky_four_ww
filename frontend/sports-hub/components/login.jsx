import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { post } from '../src/config/api';
import { AuthShell, Field } from './ui';
import useTitle from '../hooks/useTitle';

export default function Login() {
  useTitle('Sign in');
  const [form, setForm] = useState({ email: '', password: '' });
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    const email = form.email.trim().toLowerCase();
    try {
      await post(forgot ? '/api/auth/forgot-password' : '/api/auth/login', forgot ? { email } : { email, password: form.password });
      navigate(`/verify-otp?${new URLSearchParams({ type: forgot ? 'reset' : 'login', email })}`, { state });
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <AuthShell sport="football"><form className="stack" onSubmit={submit}>
      <h1>{forgot ? 'Reset password' : 'Sign in'}</h1>
      <p className="muted">{forgot ? 'We’ll email you a 6-digit code.' : 'We’ll email you a 6-digit code to finish signing in.'}</p>
      <Field label="Email"><input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></Field>
      {!forgot && <Field label="Password"><input type="password" required autoComplete="current-password" value={form.password} onChange={set('password')} /></Field>}
      {error && <p className="note error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : forgot ? 'Send code' : 'Continue'}</button>
      <div className="row between"><button type="button" className="link" onClick={() => { setForgot(!forgot); setError(''); }}>{forgot ? 'Back to sign in' : 'Forgot password?'}</button><Link className="link" to="/register" state={state}>Create an account</Link></div>
    </form></AuthShell>
  );
}
