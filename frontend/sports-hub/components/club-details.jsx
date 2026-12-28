import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { sportKey } from '../src/sports';
import Court from './Court';
import { Fixtures, Load, Pic } from './ui';
import useTitle from '../hooks/useTitle';

export default function ClubDetails() {
  const { name } = useParams();
  const club = useApi(`/api/club-details/${encodeURIComponent(name)}`);
  useTitle(club.data?.name);
  const { user, isAuthenticated, updateUser } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const change = async (url) => {
    if (!isAuthenticated()) return navigate('/login', { state: { from: `/club-details/${encodeURIComponent(name)}` } });
    setBusy(true);
    try {
      const result = await post(url);
      updateUser({ ...user, club: result.club });
      toast.success(result.message);
      club.reload();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  return (
    <Load from={club}>{(c) => {
      const mine = user?.club === c._id;
      const people = [...c.members.map((m) => ({ ...m, position: m.role === 'club_leader' ? 'Club leader' : 'Member' })), ...c.roster];
      return (
        <>
          <header className="club-hero on-dark" data-sport={sportKey(c.name)}>
            <div className="copy"><h1>{c.name}</h1><p>{c.description}</p><p>{c.players} {c.players === 1 ? 'member' : 'members'}, {c.type.toLowerCase()}</p>
              {mine ? (user.role === 'club_leader' ? <Link className="btn" to="/admin">Manage your club</Link> : <div className="row"><strong>You’re in this club.</strong><button className="btn ghost" disabled={busy} onClick={() => change('/api/clubs/leave')}>Leave club</button></div>)
                : <button className="btn" disabled={busy} onClick={() => change(`/api/clubs/${c._id}/join`)}>{isAuthenticated() ? 'Join club' : 'Sign in to join'}</button>}</div>
            <div className="shot"><Pic src={c.image} alt="" /></div>
          </header>
          <div className="section wrap split">
            <div className="stack" style={{ gap: '2rem' }}>
              <section><h2 style={{ marginBottom: '1rem' }}>Coming up</h2>{c.upcoming.length ? <Fixtures matches={c.upcoming} /> : <p className="muted">No fixtures scheduled.</p>}</section>
              <section><h2 style={{ marginBottom: '1rem' }}>Recent results</h2>{c.recent.length ? <Fixtures matches={c.recent} /> : <p className="muted">No results yet.</p>}</section>
              <section><h2 style={{ marginBottom: '1rem' }}>Squad</h2>
                {people.length ? <div className="panel table-scroll"><table className="plain"><thead><tr><th>Name</th><th>Role</th><th>Year</th><th>Department</th></tr></thead>
                  <tbody>{people.map((p) => <tr key={p._id}><td>{p.name}</td><td>{p.position}</td><td>{p.year}</td><td>{p.department}</td></tr>)}</tbody></table></div>
                  : <p className="muted">No members yet. Be the first to join.</p>}
              </section>
            </div>
            <aside data-sport={sportKey(c.name)} style={{ height: 420 }}><Court sport={c.name} /></aside>
          </div>
        </>);
    }}</Load>
  );
}
