import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../src/AuthContext';
import { formatDate, rupees } from '../../src/format';
import { Load } from '../ui';

export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const id = params.get('booking');
  const booking = useApi(id && isAuthenticated() ? `/api/me/bookings/${encodeURIComponent(id)}` : null, 5000);
  if (!id || !isAuthenticated()) return <div className="state section"><h1>Your booking</h1><p>Your profile shows whether your turf is confirmed.</p><Link className="btn" to="/profile#bookings">See my bookings</Link></div>;
  return (
    <Load from={booking}>{(b) => (
      <div className="state section">
        <h1>{{ confirmed: 'Turf booked', pending: 'Checking your payment', cancelled: 'Booking cancelled' }[b.status]}</h1>
        <p>{b.turfName}, {formatDate(b.date, { weekday: 'long', day: 'numeric', month: 'long' })} at {b.slot}. {b.paid ? `${rupees(b.price)} paid.` : b.status === 'pending' ? 'This page updates by itself.' : ''}</p>
        <Link className="btn" to="/profile#bookings">See my bookings</Link>
      </div>)}</Load>
  );
}
