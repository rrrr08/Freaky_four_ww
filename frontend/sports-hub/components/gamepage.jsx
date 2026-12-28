import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { sportKey } from '../src/sports';
import Crest from './Crest';
import { Load, PageHead } from './ui';
import Quiz from './quiz';

function PredictCard({ match, prediction, signedIn, onSaved }) {
  const [scores, setScores] = useState({ team1: match.team1_score || 0, team2: match.team2_score || 0 });
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await post('/api/me/predictions', { matchId: match._id, team1Score: Number(scores.team1), team2Score: Number(scores.team2) });
      toast.success('Prediction saved');
      onSaved();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };
  const side = (key, team, saved) => (
    <div className="side"><Crest name={team} /><h3>{team}</h3>
      {prediction ? <b>{saved}</b> : signedIn && <div className="stepper">
        <button type="button" aria-label={`Lower ${team} score`} disabled={Number(scores[key]) <= 0} onClick={() => setScores({ ...scores, [key]: Number(scores[key]) - 1 })}>−</button>
        <input type="number" inputMode="numeric" min="0" max="200" step="1" required aria-label={`${team} final score`} value={scores[key]} onChange={(e) => setScores({ ...scores, [key]: e.target.value })} />
        <button type="button" aria-label={`Raise ${team} score`} disabled={Number(scores[key]) >= 200} onClick={() => setScores({ ...scores, [key]: Number(scores[key]) + 1 })}>+</button></div>}
    </div>
  );
  return (
    <form className="predict" data-sport={sportKey(match.sport)} onSubmit={submit}>
      <div className="match-head"><span>{match.sport}</span><span>{match.status === 'live' ? `Live, ${match.time}. Now ${match.team1_score} – ${match.team2_score}` : `Starts ${match.time}`}</span></div>
      <div className="predict-body">{side('team1', match.team1, prediction?.predictedTeam1Score)}<span className="versus">{prediction ? '–' : 'v'}</span>{side('team2', match.team2, prediction?.predictedTeam2Score)}</div>
      {prediction ? <p className="note good">Your prediction is in.</p> : signedIn && <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save prediction'}</button>}
    </form>
  );
}

export default function GamePage() {
  const { isAuthenticated } = useAuth();
  const signedIn = isAuthenticated();
  const matches = useApi('/api/live_matches', 30000);
  const mine = useApi(signedIn ? '/api/me/predictions' : null, 30000);
  const leaders = useApi('/api/leader', 30000);
  const refresh = () => { mine.reload(); leaders.reload(); };
  const predictions = mine.data?.predictions || [];
  const settled = predictions.filter((p) => p.isProcessed && p.matchId);
  const profile = mine.data?.profile;

  return (
    <>
      <PageHead sport="badminton" title="Predict the score">Exact score wins 5 points, the right result and margin 3, the right result 1. You get one prediction per match.</PageHead>
      <div className="section wrap split">
        <section className="stack">
          <h2>Open matches</h2>
          {!signedIn && <p className="note"><Link className="link" to="/login" state={{ from: '/gamepage' }}>Sign in</Link> to make predictions and play the quiz.</p>}
          <Load from={matches} empty="No matches to predict right now.">{(list) => {
            const open = list.filter((m) => m.status !== 'finished');
            return open.length ? open.map((m) => <PredictCard key={m._id} match={m} signedIn={signedIn} onSaved={refresh} prediction={predictions.find((p) => p.matchId?._id === m._id)} />) : <p className="state">No matches to predict right now.</p>;
          }}</Load>
          {settled.length > 0 && <><h2>Your results</h2><ul className="panel list">{settled.map((p) => <li key={p._id} className="row between"><span>{p.matchId.team1} {p.matchId.team1_score} – {p.matchId.team2_score} {p.matchId.team2}<br /><span className="muted">You said {p.predictedTeam1Score} – {p.predictedTeam2Score}</span></span><strong>{p.points} pts</strong></li>)}</ul></>}
        </section>
        <aside className="stack">
          {profile && <div className="panel stack"><h3>Your season</h3><dl className="row between"><div><dt className="muted">Points</dt><dd className="price">{profile.total_point}</dd></div><div><dt className="muted">Accuracy</dt><dd className="price">{Math.round(profile.accuracy * 100)}%</dd></div><div><dt className="muted">Streak</dt><dd className="price">{profile.streak}</dd></div></dl></div>}
          {signedIn && <Quiz onAnswered={refresh} />}
          <div className="panel"><h3>Leaderboard</h3><Load from={leaders} empty="No players yet. Be the first.">{(list) => <table className="plain"><thead><tr><th>#</th><th>Player</th><th className="num">Points</th></tr></thead><tbody>{list.slice(0, 10).map((p, i) => <tr key={p._id} className={p._id === profile?._id ? 'me' : ''}><td>{i + 1}</td><td>{p.name}</td><td className="num">{p.total_point}</td></tr>)}</tbody></table>}</Load></div>
        </aside>
      </div>
    </>
  );
}
