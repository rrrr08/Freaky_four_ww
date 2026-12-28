import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import { useAuth } from '../src/AuthContext';

const links = [['/sports-clubs', 'Clubs'], ['/calender', 'Fixtures'], ['/result', 'Results'], ['/livesports', 'Live'], ['/gamepage', 'Predict'], ['/turf', 'Book turf'], ['/blog', 'News']];

export default function Header() {
  const { user, isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-head">
      <div className="wrap">
        <Link to="/" className="brand"><img src="/favicon.svg" alt="" />Campus Sports Hub</Link>
        <button className="menu-btn" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        <nav id="site-nav" className={`nav ${open ? 'open' : ''}`} aria-label="Main">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <NavLink to="/search" className="nav-search" aria-label="Search"><FiSearch aria-hidden="true" /><span>Search</span></NavLink>
          {isAuthenticated() ? <>
            {['admin', 'club_leader'].includes(user.role) && <NavLink to="/admin">Manage</NavLink>}
            <NavLink to="/profile" className="nav-cta">{user.name?.split(' ')[0] || 'Profile'}</NavLink>
          </> : <NavLink to="/login" className="nav-cta">Sign in</NavLink>}
        </nav>
      </div>
    </header>
  );
}
