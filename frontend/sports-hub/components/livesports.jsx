import { useState } from 'react';
import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { sportKey } from '../src/sports';
import Crest from './Crest';
import { Load, PageHead } from './ui';

const statRows = [['possession', 'Possession %'], ['shots', 'Shots'], ['shots_on_target', 'On target'], ['fouls', 'Fouls']];
const embed = (url) => /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(url || '') ? url : null;

function LiveMatch({ match }) {
  const [open, setOpen] = useState(match.status === 'live');
  const events = [...(match.events || [])].reverse();
  const upcoming = match.status === 'upcoming';
  return (
    <article className="live-match" data-sport={sportKey(match.sport)}>
      <div className="match-head"><span>{match.sport}</span><span>{match.venue}</span></div>
      <div className="live-score on-dark">
        <div className="side"><Crest name={match.team1} /><h3>{match.team1}</h3></div>
        <div className="stack" style={{ gap: '.6rem', justifyItems: 'center' }}>
          {match.status === 'live' && <span className="live-tag">{match.time}</span>}
          <span className="big">{upcoming ? match.time : `${match.team1_score}–${match.team2_score}`}</span>
          {!upcoming && match.status !== 'live' && <span>Full time</span>}
        </div>
        <div className="side"><Crest name={match.team2} /><h3>{match.team2}</h3></div>
      </div>
      {!upcoming && <div className="live-more stack"><button className="link" style={{ justifySelf: 'start' }} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide details' : 'Show details'}</button>
        {open && <div className="split">
          <div>{embed(match.url) && <iframe title={`${match.team1} v ${match.team2} stream`} src={embed(match.url)} allowFullScreen style={{ width: '100%', aspectRatio: '16/9', border: 0, marginBottom: '1rem' }} />}
            {events.length ? <ul className="timeline">{events.map((e, i) => <li key={e._id || i}><b>{e.time}</b><span><strong>{e.player}</strong>, {e.team}<br /><span className="muted">{e.description || e.type}</span></span></li>)}</ul> : <p className="muted">No events yet.</p>}</div>
          <div className="stack">{statRows.map(([key, label]) => { const { home = 0, away = 0 } = match.stats?.[key] || {}; return <div className="bar" key={key}><span>{home}</span><span>{label}</span><span>{away}</span><i style={{ '--share': `${home + away ? (home / (home + away)) * 100 : 50}%` }} /></div>; })}</div>
        </div>}</div>}
    </article>
  );
}

export default function LiveSports() {
  const matches = useApi('/api/live_matches', 15000);
  return (
    <>
      <PageHead sport="basketball" title="Live scores">Scores refresh on their own while you watch.</PageHead>
      <section className="section wrap"><Load from={matches} empty="No matches today.">{(list) => <div className="stack" style={{ gap: '1.75rem' }}>{list.map((m) => <LiveMatch key={m._id} match={m} />)}<p><Link className="link" to="/gamepage">Predict a final score</Link></p></div>}</Load></section>
    </>
  );
}
