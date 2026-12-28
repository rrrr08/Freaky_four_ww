import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { formatDate, rupees } from '../src/format';
import { Confirm, Load } from './ui';

// Slots are campus (India) time wherever the visitor is.
const isOver = (b) => new Date(`${b.date}T${b.slot}:00+05:30`) <= new Date();
const label = (b) => (b.status === 'cancelled' ? 'Cancelled' : b.status === 'pending' ? 'Awaiting payment' : isOver(b) ? 'Played' : b.paid ? 'Paid' : 'Pay at the ground');

export default function Bookings() {
  const bookings = useApi('/api/me/bookings');
  const [cancelling, setCancelling] = useState(null);
  const cancel = async () => {
    try { await post(`/api/me/bookings/${cancelling._id}/cancel`); toast.success('Booking cancelled'); }
    catch (error) { toast.error(error.message); }
    setCancelling(null); bookings.reload();
  };
  return (
    <section className="panel" id="bookings"><h2>Your turf bookings</h2>
      <Load from={bookings} empty={<>No bookings yet. <Link className="link" to="/turf">Book a turf</Link></>}>{(list) => <ul className="list">{list.map((b) => (
        <li key={b._id} className="row between"><span><strong>{b.turfName}</strong><br /><span className="muted">{formatDate(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} at {b.slot}, {rupees(b.price)}</span></span>
          <span className="row"><span className={`tag ${b.status}`}>{label(b)}</span>{b.active && !b.paid && !isOver(b) && <button className="link danger" onClick={() => setCancelling(b)} aria-label={`Cancel ${b.turfName} on ${b.date}`}>Cancel</button>}{b.active && b.paid && !isOver(b) && <Link className="link" to="/contact">Change</Link>}</span></li>))}</ul>}</Load>
      {cancelling && <Confirm title="Cancel this booking?" action="Cancel booking" keep="Keep it" onConfirm={cancel} onClose={() => setCancelling(null)}>{cancelling.turfName} on {formatDate(cancelling.date)} at {cancelling.slot} will be free for someone else to book.</Confirm>}
    </section>
  );
}
