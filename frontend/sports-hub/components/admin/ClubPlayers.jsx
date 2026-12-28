import { useState } from 'react';
import toast from 'react-hot-toast';
import useApi from '../../hooks/useApi';
import { post } from '../../src/config/api';
import { Dialog, Field, Load } from '../ui';
import { Confirm } from './ResourceManager';

function NewPlayer({ clubId, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', year: '', department: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { toast.success((await post('/api/admin/clubs/add-new-player', { clubId, playerData: form })).message); onSaved(); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Dialog label="Add new player" onClose={onClose}><form className="dialog-body stack" onSubmit={submit}><h2>Add new player</h2>
      <p className="muted">This creates an account. They choose a password with “Forgot password” on the sign-in page.</p>
      <div className="form-grid"><Field label="Name"><input required value={form.name} onChange={set('name')} /></Field><Field label="Email"><input type="email" required value={form.email} onChange={set('email')} /></Field>
        <Field label="Year"><select value={form.year} onChange={set('year')}><option value="">Not set</option>{['First Year', 'Second Year', 'Third Year', 'Final Year'].map((y) => <option key={y}>{y}</option>)}</select></Field><Field label="Department"><input value={form.department} onChange={set('department')} /></Field></div>
      {error && <p className="note error" role="alert">{error}</p>}<div className="row"><button className="btn" disabled={busy}>Add player</button><button type="button" className="btn ghost" onClick={onClose}>Cancel</button></div></form></Dialog>
  );
}

export default function ClubPlayers({ user }) {
  const isAdmin = user.role === 'admin';
  const clubs = useApi(isAdmin ? '/api/clubs' : '/api/clubs/my-club');
  const users = useApi(isAdmin ? '/api/admin/users' : null);
  const [picked, setPicked] = useState('');
  const [person, setPerson] = useState('');
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const club = clubs.data?.find((c) => c._id === picked) || clubs.data?.[0];
  const players = useApi(club ? `/api/admin/clubs/${club._id}/players` : null);
  const refresh = () => { players.reload(); clubs.reload(); if (isAdmin) users.reload(); };
  const run = async (url, body) => {
    try { toast.success((await post(url, body)).message); refresh(); } catch (error) { toast.error(error.message); }
  };
  const free = (users.data?.users || []).filter((u) => !u.club && u.role === 'user');

  return (
    <section>
      <div className="toolbar"><h1>Players</h1>{club && <button className="btn" onClick={() => setAdding(true)}>Add new player</button>}</div>
      <Load from={clubs} empty="Create a club first.">{(list) => <>
        <div className="panel form-grid" style={{ marginBottom: '1rem' }}>
          {isAdmin ? <Field label="Club"><select value={club._id} onChange={(e) => { setPicked(e.target.value); setPerson(''); }}>{list.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field> : <h2>{club.name}</h2>}
          {isAdmin && <form className="row" style={{ alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); run('/api/admin/clubs/add-player', { userId: person, clubId: club._id }); setPerson(''); }}>
            <Field label="Add an existing user"><select required value={person} onChange={(e) => setPerson(e.target.value)}><option value="">Choose</option>{free.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.email})</option>)}</select></Field><button className="btn ghost">Add</button></form>}
        </div>
        <Load from={players}>{({ players: people }) => people.length ? <ul className="panel list">{people.map((p) => {
          const leader = p.role === 'club_leader';
          return <li key={p._id} className="admin-row"><div><strong>{p.name}</strong>{leader && ' (club leader)'}<p className="muted">{[p.email, p.year, p.department].filter(Boolean).join(', ')}</p></div><div className="row">
            {isAdmin && p.role !== 'admin' && <button className="link" onClick={() => (leader ? run('/api/admin/club-leader/remove', { clubId: club._id }) : run('/api/admin/club-leader/assign', { userId: p._id, clubId: club._id }))}>{leader ? 'Remove as leader' : 'Make leader'}</button>}
            {!leader && <button className="link danger" onClick={() => setRemoving(p)}>Remove</button>}</div></li>;
        })}</ul> : <p className="state">No players in this club yet.</p>}</Load>
      </>}</Load>
      {adding && <NewPlayer clubId={club._id} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); refresh(); }} />}
      {removing && <Confirm title={`Remove ${removing.name}?`} action="Remove" onClose={() => setRemoving(null)} onConfirm={async () => { await run('/api/admin/clubs/remove-player', { userId: removing._id }); setRemoving(null); }}>They keep their account and can join another club.</Confirm>}
    </section>
  );
}
