import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../hooks/useApi';
import { apiRequest, post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import Bookings from './Bookings';
import { Field, PageHead } from './ui';

const roles = { admin: 'Administrator', club_leader: 'Club leader', user: 'Student' };
const years = ['First Year', 'Second Year', 'Third Year', 'Final Year'];

function Details({ user, onSaved }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const rows = [['Email', user.email], ['Mobile', user.mobile], ['Year', user.year], ['Department', user.department], ['Account', roles[user.role]]].filter(([, v]) => v);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { onSaved(await apiRequest('/api/me/profile', { method: 'PUT', body: form })); setForm(null); toast.success('Profile saved'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  if (!form) return (
    <section className="panel"><div className="row between"><h2>Your details</h2><button className="link" onClick={() => setForm({ name: user.name || '', mobile: user.mobile || '', year: user.year || '', department: user.department || '' })}>Edit</button></div>
      <table className="plain"><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table></section>
  );
  return (
    <form className="panel stack" onSubmit={submit}><h2>Edit your details</h2>
      <div className="pair"><Field label="Full name"><input required minLength="2" maxLength="100" autoComplete="name" {...bind('name')} /></Field><Field label="Mobile number"><input type="tel" autoComplete="tel" {...bind('mobile')} /></Field></div>
      <div className="pair"><Field label="Year"><select {...bind('year')}><option value="">Not set</option>{[...new Set([...years, form.year].filter(Boolean))].map((y) => <option key={y}>{y}</option>)}</select></Field><Field label="Department"><input maxLength="100" {...bind('department')} /></Field></div>
      {error && <p className="note error" role="alert">{error}</p>}
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="btn ghost" onClick={() => { setForm(null); setError(''); }}>Cancel</button></div>
    </form>
  );
}

function Password() {
  const blank = { currentPassword: '', newPassword: '' };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await post('/api/me/password', form); setForm(blank); toast.success('Password changed'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <form className="panel stack" onSubmit={submit}><h2>Change password</h2>
      <div className="pair"><Field label="Current password"><input type="password" required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></Field>
        <Field label="New password (8 or more characters)"><input type="password" required minLength="8" maxLength="72" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field></div>
      {error && <p className="note error" role="alert">{error}</p>}
      <div><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button></div>
    </form>
  );
}

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const club = useApi(user.club ? '/api/clubs/my-club' : null);
  const stats = user.predictionStats;
  useEffect(() => { if (hash === '#bookings') document.getElementById('bookings')?.scrollIntoView(); }, [hash]);
  return (
    <>
      <PageHead sport="other" title={user.name} />
      <div className="section wrap split">
        <div className="stack" style={{ gap: '1.5rem' }}>
          <Bookings />
          <Details user={user} onSaved={(saved) => updateUser({ ...user, ...saved })} />
          <Password />
        </div>
        <aside className="stack">
          <div className="panel stack"><h3>Your club</h3>{club.data?.[0] ? <Link className="link" to={`/club-details/${encodeURIComponent(club.data[0].name)}`}>{club.data[0].name}</Link> : <><p className="muted">You haven’t joined a club.</p><Link className="link" to="/sports-clubs">Find one</Link></>}</div>
          <div className="panel stack"><h3>Predictions</h3><p>{stats ? `${stats.total_point} points, ${Math.round(stats.accuracy * 100)}% accuracy` : 'No predictions yet.'}</p><Link className="link" to="/gamepage">{stats ? 'See your predictions' : 'Predict a score'}</Link></div>
          {['admin', 'club_leader'].includes(user.role) && <Link className="btn" to="/admin">Open management</Link>}
          <button className="btn ghost" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </aside>
      </div>
    </>
  );
}
