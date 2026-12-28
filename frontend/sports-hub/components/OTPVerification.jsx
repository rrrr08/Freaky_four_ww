import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { AuthShell, Field } from './ui';
import useTitle from '../hooks/useTitle';

export default function OTPVerification() {
  useTitle('Enter your code');
  const [params] = useSearchParams();
  const email = params.get('email');
  const reset = params.get('type') === 'reset';
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(30);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await post(reset ? '/api/auth/verify-reset-token' : '/api/auth/verify-otp', { email, otp });
      if (reset) return navigate('/reset-password', { state: { email, token: otp } });
      login(result.user, result.token);
      navigate(state?.from || '/', { replace: true });
    } catch (e) { setError(e.message); setBusy(false); }
  };
  const resend = async () => {
    setWait(30); setError('');
    try { await post(reset ? '/api/auth/forgot-password' : '/api/auth/resend-otp', { email }); toast.success('New code sent'); } catch (e) { setError(e.message); }
  };
  if (!email) return <div className="state section"><p>This link is incomplete.</p><Link className="btn" to="/login">Back to sign in</Link></div>;
  return (
    <AuthShell sport="tennis"><form className="stack" onSubmit={submit}>
      <h1>Enter your code</h1><p className="muted">We sent a 6-digit code to {email}. It works for 10 minutes.</p>
      <Field label="Code"><input className="code-input" inputMode="numeric" autoComplete="one-time-code" autoFocus required pattern="\d{6}" maxLength="6" title="6 digits" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} /></Field>
      {error && <p className="note error" role="alert">{error}</p>}
      <button className="btn" disabled={busy || otp.length !== 6}>{busy ? 'Checking…' : 'Continue'}</button>
      <div className="row between"><button type="button" className="link" disabled={wait > 0} onClick={resend}>{wait ? `Send again in ${wait}s` : 'Send a new code'}</button><Link className="link" to="/login">Use another email</Link></div>
    </form></AuthShell>
  );
}
