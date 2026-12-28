import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../src/AuthContext';

export default function SignedIn({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <p className="state" role="status">Loading…</p>;
  return isAuthenticated() ? children : <Navigate to="/login" replace state={{ from: pathname }} />;
}
