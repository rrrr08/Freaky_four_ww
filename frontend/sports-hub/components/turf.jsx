import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { formatDate, isoDay, rupees } from '../src/format';
import { Dialog, Field, Load, PageHead, Pic } from './ui';

function Booking({ turf, onClose }) {
  const [date, setDate] = useState(isoDay(1));
  const [slot, setSlot] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const slots = useApi(date ? `/api/turfs/${turf._id}/slots?date=${date}` : null);
  const online = slots.data?.payment === 'online';

  const submit = async (event) => {
    event.preventDefault();
    if (!slot) return setError('Choose a start time first.');
    setBusy(true); setError('');
    try {
      const { url, booking } = await post('/api/booking', { turfId: turf._id, date, slot });
      if (url) return window.location.assign(url);
      setDone(booking);
    } catch (e) {
      setError(e.message);
      if (e.status === 409) { setSlot(''); slots.reload(); }
    }
    setBusy(false);
  };

  if (done) return (
    <Dialog label="Turf booked" onClose={onClose}>
      <div className="dialog-body stack"><h2>Turf booked</h2>
        <p>{done.turfName}, {formatDate(done.date, { weekday: 'long', day: 'numeric', month: 'long' })} at {done.slot}. Pay {rupees(done.price)} at the ground.</p>
        <div className="row"><Link className="btn" to="/profile#bookings">See my bookings</Link><button className="btn ghost" onClick={onClose}>Close</button></div></div>
    </Dialog>
  );
  return (
    <Dialog label={`Book ${turf.name}`} onClose={onClose}>
      <form className="dialog-body stack" onSubmit={submit}>
        <h2>Book {turf.name}</h2><p className="muted">{turf.location}. {rupees(turf.price)} for two hours.</p>
        <Field label="Date"><input type="date" required min={isoDay()} max={isoDay(60)} value={date} onChange={(e) => { setDate(e.target.value); setSlot(''); setError(''); }} /></Field>
        <fieldset className="slots"><legend>Start time</legend>
          {slots.error ? <p className="note error" role="alert">{slots.error.message}</p> : !slots.data ? <p className="muted" role="status">Checking times…</p>
            : slots.data.slots.some((s) => s.free) ? <div className="slot-grid">{slots.data.slots.map((s) => <button type="button" className="chip" key={s.time} disabled={!s.free} aria-pressed={slot === s.time} onClick={() => { setSlot(s.time); setError(''); }}>{s.time}{!s.free && <span className="sr-only"> unavailable</span>}</button>)}</div>
              : <p className="note">No times left on this day. Try another date.</p>}
        </fieldset>
        {error && <p className="note error" role="alert">{error}</p>}
        <div className="row"><button className="btn" disabled={busy || !slots.data}>{busy ? 'Booking…' : online ? `Pay ${rupees(turf.price)}` : 'Book and pay at the ground'}</button><button type="button" className="btn ghost" onClick={onClose}>Cancel</button></div>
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
      <PageHead sport="football" title="Book a turf">Choose a ground, a day and a free two-hour slot.</PageHead>
      <section className="section wrap"><Load from={turfs} empty="No turfs are listed yet.">{(list) => <div className="stack" style={{ gap: '1.5rem' }}>{list.map((t) => (
        <article className={`turf ${t.availability ? '' : 'closed'}`} key={t._id}><div className="shot"><Pic src={t.imageUrl} alt="" /></div><div className="copy"><h2>{t.name}</h2><p className="muted">{t.location}</p><p className="price">{rupees(t.price)}</p>
          <button className="btn" disabled={!t.availability} onClick={() => book(t)}>{t.availability ? 'Choose a time' : 'Not available'}</button></div></article>))}</div>}</Load></section>
      {chosen && <Booking turf={chosen} onClose={() => setChosen(null)} />}
    </>
  );
}
