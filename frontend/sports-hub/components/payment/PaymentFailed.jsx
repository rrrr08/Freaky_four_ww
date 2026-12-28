import { Link } from 'react-router-dom';

export default function PaymentFailed() {
  return <div className="state section"><h1>Booking not completed</h1><p>The payment was cancelled or didn’t go through, so nothing is booked.</p><Link className="btn" to="/turf">Try again</Link></div>;
}
