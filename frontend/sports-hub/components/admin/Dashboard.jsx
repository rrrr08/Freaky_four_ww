import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../src/AuthContext';
import useApi from '../../hooks/useApi';
import ClubPlayers from './ClubPlayers';
import Overview from './Overview';
import ResourceManager from './ResourceManager';
import { resources } from './resources';
import './admin.css';

const adminTabs = [['overview', 'Overview'], ['live', 'Live matches'], ['fixtures', 'Fixtures'], ['matches', 'Results'], ['clubs', 'Clubs'], ['players', 'Players'], ['users', 'Users'], ['turfs', 'Turfs'], ['bookings', 'Bookings'], ['messages', 'Messages'], ['news', 'News'], ['gallery', 'Gallery'], ['quiz', 'Quiz'], ['reviews', 'Reviews']];
const leaderTabs = [['players', 'Players'], ['fixtures', 'Fixtures']];

function LeaderFixtures() {
  const club = useApi('/api/clubs/my-club');
  const sport = club.data?.[0]?.name.replace(/\s*club$/i, '').toLowerCase();
  return sport ? <ResourceManager resource={resources.fixtures} isAdmin={false} filter={(m) => m.category.toLowerCase() === sport} /> : <p className="state">{club.loading ? 'Loading…' : 'You don’t have a club yet. Ask an admin to assign one.'}</p>;
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isAdmin = user.role === 'admin';
  if (!isAdmin && user.role !== 'club_leader') return <div className="state section"><h1>Admins only</h1><p>Your account can’t open this page.</p><Link className="btn" to="/">Back to home</Link></div>;

  const tabs = isAdmin ? adminTabs : leaderTabs;
  const tab = tabs.some(([key]) => key === params.get('tab')) ? params.get('tab') : tabs[0][0];
  return (
    <div className="admin">
      <aside className="admin-side on-dark">
        <Link to="/" className="brand"><img src="/favicon.svg" alt="" />Sports Hub</Link>
        <nav aria-label="Admin">{tabs.map(([key, label]) => <Link key={key} to={`/admin?tab=${key}`} aria-current={key === tab ? 'page' : undefined}>{label}</Link>)}</nav>
        <div className="admin-user"><span>{user.name}</span><button className="link" onClick={() => { logout(); navigate('/'); }}>Sign out</button></div>
      </aside>
      <div className="admin-main">
        {tab === 'overview' ? <Overview /> : tab === 'players' ? <ClubPlayers user={user} /> : tab === 'fixtures' && !isAdmin ? <LeaderFixtures /> : <ResourceManager key={tab} resource={resources[tab]} isAdmin={isAdmin} />}
      </div>
    </div>
  );
}
