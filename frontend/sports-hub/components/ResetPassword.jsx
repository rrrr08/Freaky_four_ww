import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { post } from '../src/config/api';
import { AuthShell, Field } from './ui';
import useTitle from '../hooks/useTitle';

export default function ResetPassword() {
  useTitle('New password');
  const { state } = useLocation();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!state?.email || !state?.token) return <div className="state section"><p>Please request a new code to reset your password.</p><Link className="btn" to="/login">Back to sign in</Link></div>;
  const submit = async (event) => {
    event.preventDefault();
    if (password !== confirm) return setError('Passwords don’t match');
    setBusy(true); setError('');
    try { await post('/api/auth/reset-password', { email: state.email, resetToken: state.token, newPassword: password }); toast.success('Password changed. Please sign in.'); navigate('/login', { replace: true }); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <AuthShell sport="swimming"><form className="stack" onSubmit={submit}><h1>Choose a new password</h1>
      <Field label="New password"><input type="password" required minLength="8" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      <Field label="Confirm new password"><input type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
      {error && <p className="note error" role="alert">{error}</p>}<button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button></form></AuthShell>
  );
}
