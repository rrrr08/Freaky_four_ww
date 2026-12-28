import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { post } from '../../src/config/api';

export default function PaymentFailed() {
  const [params] = useSearchParams();
  const id = params.get('booking');
  // Frees the slot now. If this fails, the hold runs out by itself after half an hour.
  useEffect(() => { if (id) post(`/api/me/bookings/${encodeURIComponent(id)}/cancel`).catch(() => {}); }, [id]);
  return <div className="state section"><h1>Booking not completed</h1><p>The payment was cancelled or didn’t go through, so nothing is booked.</p><Link className="btn" to="/turf">Try again</Link></div>;
}
