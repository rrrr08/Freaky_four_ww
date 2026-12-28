import { Link, useNavigate } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { useAuth } from '../src/AuthContext';
import { PageHead } from './ui';

const roles = { admin: 'Administrator', club_leader: 'Club leader', user: 'Student' };

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const club = useApi(user.club ? '/api/clubs/my-club' : null);
  const stats = user.predictionStats;
  const rows = [['Email', user.email], ['Mobile', user.mobile], ['Year', user.year], ['Department', user.department], ['Account', roles[user.role]]].filter(([, v]) => v);
  return (
    <>
      <PageHead sport="other" title={user.name} />
      <div className="section wrap split">
        <section className="panel"><h2>Your details</h2><table className="plain"><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table></section>
        <aside className="stack">
          <div className="panel stack"><h3>Your club</h3>{club.data?.[0] ? <Link className="link" to={`/club-details/${encodeURIComponent(club.data[0].name)}`}>{club.data[0].name}</Link> : <><p className="muted">You haven’t joined a club.</p><Link className="link" to="/sports-clubs">Find one</Link></>}</div>
          <div className="panel stack"><h3>Predictions</h3><p>{stats ? `${stats.total_point} points, ${Math.round(stats.accuracy * 100)}% accuracy` : 'No predictions yet.'}</p><Link className="link" to="/gamepage">Predict a score</Link></div>
          {['admin', 'club_leader'].includes(user.role) && <Link className="btn" to="/admin">Open management</Link>}
          <button className="btn ghost" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </aside>
      </div>
    </>
  );
}
