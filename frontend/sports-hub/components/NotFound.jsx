import { Link } from 'react-router-dom';

export default function NotFound() {
  return <div className="state section"><h1>Out of bounds</h1><p>We couldn’t find that page.</p><Link className="btn" to="/">Back to home</Link></div>;
}
