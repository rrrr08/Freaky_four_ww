import { Link } from 'react-router-dom';

export default function PaymentSuccess() {
  return <div className="state section"><h1>Payment received</h1><p>Stripe will email your receipt with the turf, date and time.</p><Link className="btn" to="/turf">Back to turfs</Link></div>;
}
