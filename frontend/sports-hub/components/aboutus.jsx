import { Link } from 'react-router-dom';
import { PageHead } from './ui';

export default function AboutUs() {
  return (
    <>
      <PageHead sport="other" title="About the hub">Campus Sports Hub puts clubs, fixtures, scores and grounds in one place, so it’s easier to turn up and play.</PageHead>
      <section className="section wrap grid">
        <div className="panel stack"><h2>Play</h2><p>Join a club at any level. Squads, fixtures and results sit on each club’s page.</p><Link className="link" to="/sports-clubs">Browse clubs</Link></div>
        <div className="panel stack"><h2>Follow</h2><p>Watch live scores, predict the result and climb the leaderboard.</p><Link className="link" to="/livesports">See live scores</Link></div>
        <div className="panel stack"><h2>Book</h2><p>See which times are free and reserve a campus turf for your own game.</p><Link className="link" to="/turf">Find a turf</Link></div>
      </section>
    </>
  );
}
