import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { Dialog, Field, Load, PageHead, Pic } from './ui';

const slots = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
const isoDay = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const rupees = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

function Booking({ turf, onClose }) {
  const [form, setForm] = useState({ date: isoDay(1), slot: '18:00' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const { url } = await post('/api/booking', { turfId: turf._id, ...form });
      window.location.assign(url);
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Dialog label={`Book ${turf.name}`} onClose={onClose}>
      <form className="dialog-body stack" onSubmit={submit}>
        <h2>Book {turf.name}</h2><p className="muted">{turf.location}. {rupees(turf.price)} for the session.</p>
        <div className="pair">
          <Field label="Date"><input type="date" required min={isoDay(1)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Start time"><select value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value })}>{slots.map((s) => <option key={s}>{s}</option>)}</select></Field>
        </div>
        {error && <p className="note error" role="alert">{error}</p>}
        <div className="row"><button className="btn" disabled={busy}>{busy ? 'Opening payment…' : `Pay ${rupees(turf.price)}`}</button><button type="button" className="btn ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Dialog>
  );
}

export default function Turf() {
  const turfs = useApi('/api/turfs');
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState(null);
  const book = (turf) => isAuthenticated() ? setChosen(turf) : navigate('/login', { state: { from: '/turf' } });
  return (
    <>
      <PageHead sport="football" title="Book a turf">Choose a ground, a day and a time, then pay online.</PageHead>
      <section className="section wrap"><Load from={turfs} empty="No turfs are listed yet.">{(list) => <div className="stack" style={{ gap: '1.5rem' }}>{list.map((t) => (
        <article className={`turf ${t.availability ? '' : 'closed'}`} key={t._id}><div className="shot"><Pic src={t.imageUrl} alt="" /></div><div className="copy"><h2>{t.name}</h2><p className="muted">{t.location}</p><p className="price">{rupees(t.price)}</p>
          <button className="btn" disabled={!t.availability} onClick={() => book(t)}>{t.availability ? 'Choose a time' : 'Not available'}</button></div></article>))}</div>}</Load></section>
      {chosen && <Booking turf={chosen} onClose={() => setChosen(null)} />}
    </>
  );
}
