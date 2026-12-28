import { useState } from 'react';
import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { sportKey } from '../src/sports';
import { Chips, Load, PageHead, Pic } from './ui';

export default function SportsClubs() {
  const clubs = useApi('/api/clubs');
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const types = ['All', ...new Set((clubs.data || []).map((c) => c.type))];
  const text = search.trim().toLowerCase();

  return (
    <>
      <PageHead sport="basketball" title="Clubs">Pick a sport and join in. Most clubs welcome beginners.</PageHead>
      <section className="section wrap">
        <div className="toolbar">
          <Chips label="Club type" options={types} value={type} onChange={setType} />
          <input className="input" style={{ maxWidth: 280 }} type="search" aria-label="Search clubs" placeholder="Search clubs" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Load from={clubs} empty="No clubs yet.">{(list) => {
          const shown = list.filter((c) => (type === 'All' || c.type === type) && `${c.name} ${c.description}`.toLowerCase().includes(text));
          return shown.length ? <div className="grid">{shown.map((club) => (
            <Link className="club-tile" key={club._id} data-sport={sportKey(club.name)} to={`/club-details/${encodeURIComponent(club.name)}`}>
              <div className="shot"><Pic src={club.image} alt="" /></div>
              <div><h2>{club.name}</h2><p>{club.description}</p>{club.players > 0 && <p className="count">{club.players} {club.players === 1 ? 'member' : 'members'}</p>}</div>
            </Link>))}</div> : <p className="state">No clubs match your search.</p>;
        }}</Load>
      </section>
    </>
  );
}
