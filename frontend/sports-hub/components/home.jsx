import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { formatDate } from '../src/format';
import { sportKey } from '../src/sports';
import Court from './Court';
import Crest from './Crest';
import { Stories } from './story';
import { Fixtures, Load, Pic } from './ui';

const turfPhoto = 'https://images.unsplash.com/photo-1459865264687-595d652de67e?auto=format&fit=crop&w=1800&q=75';

function Scoreboard({ match }) {
  return (
    <div className="board on-dark">
      <div className="board-top"><span className="live-tag">{match.sport}</span><span>{match.time}</span></div>
      {[[match.team1, match.team1_score], [match.team2, match.team2_score]].map(([team, score]) => <div className="board-row" key={team}><Crest name={team} /><span>{team}</span><b>{score}</b></div>)}
      <div className="board-foot row"><Link className="btn" to="/livesports">Follow live</Link><Link className="btn ghost" to="/gamepage">Predict the score</Link></div>
    </div>
  );
}

function CourtTile({ club, next }) {
  return (
    <Link className="court-tile" data-sport={sportKey(club.name)} to={`/club-details/${encodeURIComponent(club.name)}`}>
      <div className="field-art"><Court sport={club.name} /></div>
      <div className="label"><strong>{club.name.replace(/\s*club$/i, '')}</strong><span>{next ? `Next match ${formatDate(next.date, { day: 'numeric', month: 'short' })}` : 'Open to join'}</span></div>
    </Link>
  );
}

export default function Home() {
  const recent = useApi('/api/recent_matches');
  const upcoming = useApi('/api/upcoming_matches');
  const clubs = useApi('/api/clubs');
  const news = useApi('/api/news');
  const live = useApi('/api/live_matches', 20000);
  const match = live.data?.find((m) => m.status === 'live');
  const nextFor = (club) => upcoming.data?.find((m) => sportKey(m.category) === sportKey(club.name) && sportKey(club.name) !== 'other');

  return (
    <>
      <section className="hero">
        <div className="wrap hero-top">
          <div><h1>What are you playing this week?</h1><p>Pick a court to meet the club, see its fixtures and join.</p></div>
          {match && <Scoreboard match={match} />}
        </div>
        <Load from={clubs} empty="No clubs yet.">{(list) => <div className="courts">{list.slice(0, 6).map((club) => <CourtTile key={club._id} club={club} next={nextFor(club)} />)}</div>}</Load>
      </section>
      <section className="section wrap">
        <div className="section-head"><h2>Coming up</h2><Link className="link" to="/calender">All fixtures</Link></div>
        <Load from={upcoming} empty="No fixtures are scheduled yet.">{(list) => <Fixtures matches={list.slice(0, 4)} />}</Load>
      </section>
      <section className="feature on-dark">
        <Pic src={turfPhoto} alt="" />
        <div className="wrap"><div><h2>Got a team but no pitch?</h2><p>Book a campus turf by the session and see free times straight away.</p></div><Link className="btn" to="/turf">Book a turf</Link></div>
      </section>
      <section className="section wrap">
        <div className="section-head"><h2>Latest results</h2><Link className="link" to="/result">All results</Link></div>
        <Load from={recent} empty="No results yet.">{(list) => <Fixtures matches={list.slice(0, 4)} />}</Load>
      </section>
      <section className="section wrap">
        <div className="section-head"><h2>News</h2><Link className="link" to="/blog">All news</Link></div>
        <Load from={news} empty="No news yet.">{(list) => <Stories list={list.slice(0, 3)} />}</Load>
      </section>
    </>
  );
}
