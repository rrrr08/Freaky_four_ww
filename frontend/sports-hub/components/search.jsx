import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { rupees } from '../src/format';
import { Fixtures, Load, PageHead } from './ui';
import { Stories } from './story';

const Group = ({ title, items, children }) => (items.length ? <section><h2 style={{ marginBottom: '1rem' }}>{title}</h2>{children}</section> : null);

export default function Search() {
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const [text, setText] = useState(query);
  const found = useApi(query.length > 1 ? `/api/search?q=${encodeURIComponent(query)}` : null);
  return (
    <>
      <PageHead sport="tennis" title="Search">Find a club, team, match, story or ground.</PageHead>
      <div className="section wrap stack" style={{ gap: '2.5rem' }}>
        <form className="search-form" role="search" onSubmit={(e) => { e.preventDefault(); setParams({ q: text.trim() }); }}>
          <input className="input" type="search" autoFocus required minLength="2" maxLength="60" aria-label="Search the site" placeholder="Try football or Arts Arrows" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn">Search</button></form>
        {query.length > 1 && <Load from={found}>{(r) => Object.values(r).some((list) => list.length) ? <>
          <Group title="Clubs" items={r.clubs}><ul className="list">{r.clubs.map((c) => <li key={c._id}><Link className="link" to={`/club-details/${encodeURIComponent(c.name)}`}>{c.name}</Link><p className="muted">{c.description}</p></li>)}</ul></Group>
          <Group title="Coming up" items={r.upcoming}><Fixtures matches={r.upcoming} /></Group>
          <Group title="Results" items={r.results}><Fixtures matches={r.results} /></Group>
          <Group title="Grounds" items={r.turfs}><ul className="list">{r.turfs.map((t) => <li key={t._id}><Link className="link" to="/turf">{t.name}</Link><p className="muted">{t.location}, {rupees(t.price)}</p></li>)}</ul></Group>
          <Group title="News" items={r.news}><Stories list={r.news} /></Group>
        </> : <p className="state">Nothing matches “{query}”. Try a sport or a team name.</p>}</Load>}
      </div>
    </>
  );
}
