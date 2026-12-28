import { Link } from 'react-router-dom';
import useTitle from '../hooks/useTitle';

export default function NotFound() {
  useTitle('Page not found');
  return <div className="state section"><h1>Out of bounds</h1><p>We couldn’t find that page.</p><Link className="btn" to="/">Back to home</Link></div>;
}
