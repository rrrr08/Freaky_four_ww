import { useEffect, useRef, useState } from 'react';
import useTitle from '../hooks/useTitle';
import { downloadEvent } from '../src/calendarFile';
import { formatDate } from '../src/format';
import { sportKey } from '../src/sports';
import Court from './Court';
import Crest from './Crest';

export function PageHead({ title, sport, children }) {
  useTitle(title);
  return (
    <header className="page-head" data-sport={sportKey(sport)}>
      <div><h1>{title}</h1>{children && <p>{children}</p>}</div>
      <div className="art"><Court sport={sport} wide /></div>
    </header>
  );
}

export const AuthShell = ({ sport = 'football', children }) => (
  <div className="auth" data-sport={sport}>{children}<div className="art"><Court sport={sport} /></div></div>
);

/** Shows loading, error and empty states for a useApi result, or the content. */
export function Load({ from, empty = 'Nothing here yet.', children }) {
  const { data, error, loading, reload } = from;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, [loading]);
  if (loading) return <p className="state" role="status">{slow ? 'The server is waking up. This can take up to a minute.' : 'Loading…'}</p>;
  if (error) return <div className="state" role="alert"><p>{error.message}</p><button className="btn ghost" onClick={reload}>Try again</button></div>;
  if (!data || (Array.isArray(data) && !data.length)) return <p className="state">{empty}</p>;
  return children(data);
}

export function Pic({ src, alt = '', ...props }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <div className="pic missing" role={alt ? 'img' : undefined} aria-label={alt || undefined}>{alt.slice(0, 24)}</div>;
  return <img className="pic" src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} {...props} />;
}

export function MatchCard({ match }) {
  const played = match.team1_score !== undefined;
  const sides = [[match.team1, match.team1_score, match.team2_score], [match.team2, match.team2_score, match.team1_score]];
  return (
    <li className="match" data-sport={sportKey(match.category)}>
      <div className="match-head"><span>{match.category}</span><span>{formatDate(match.date, { weekday: 'short', day: 'numeric', month: 'short' })}{!played && `, ${match.time}`}</span></div>
      <div className="match-body">{sides.map(([team, score, other], i) => (
        <div key={i} className={`match-team ${played && score > other ? 'won' : ''} ${played && score < other ? 'lost' : ''}`}><Crest name={team} /><span>{team}</span>{played && <b>{score}</b>}</div>))}</div>
      <div className="match-foot"><span>{match.venue}{played && match.mvp && `. MVP: ${match.mvp}`}</span>{!played && /^\d{1,2}:\d{2}$/.test(match.time) && <button className="link" aria-label={`Add ${match.team1} v ${match.team2} to your calendar`} onClick={() => downloadEvent({ id: match._id, title: `${match.team1} v ${match.team2}`, place: match.venue, date: match.date, time: match.time })}>Add to calendar</button>}</div>
    </li>
  );
}
export const Fixtures = ({ matches }) => <ul className="matches">{matches.map((m) => <MatchCard key={m._id} match={m} />)}</ul>;

export const Chips = ({ label, options, value, onChange }) => (
  <div className="chips" role="group" aria-label={label}>
    {options.map((option) => <button key={option} className="chip" data-sport={sportKey(option) === 'other' ? undefined : sportKey(option)} aria-pressed={option === value} onClick={() => onChange(option)}>{option}</button>)}
  </div>
);

export const Field = ({ label, error, children }) => (
  <label className="field">{label}{children}{error && <small role="alert">{error}</small>}</label>
);

export function Dialog({ label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>{children}</dialog>;
}

export function Confirm({ title, children, action, keep = 'Cancel', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } };
  return <Dialog label={title} onClose={onClose}><div className="dialog-body stack"><h2>{title}</h2><p>{children}</p><div className="row"><button className="btn danger" disabled={busy} onClick={run}>{action}</button><button className="btn ghost" onClick={onClose}>{keep}</button></div></div></Dialog>;
}
