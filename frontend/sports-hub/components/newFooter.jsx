import { Link } from 'react-router-dom';

const links = [['/sports-clubs', 'Clubs'], ['/calender', 'Fixtures'], ['/result', 'Results'], ['/table', 'League tables'], ['/livesports', 'Live scores'], ['/gamepage', 'Predictions'], ['/turf', 'Book turf'], ['/blog', 'News'], ['/gallery', 'Gallery'], ['/reviews', 'Reviews'], ['/chatbot', 'Ask the coach'], ['/aboutus', 'About'], ['/contact', 'Contact and help'], ['/privacy', 'Privacy']];

export default function Footer() {
  return (
    <footer className="site-foot on-dark">
      <div className="wrap">
        <div><strong className="brand">Campus Sports Hub</strong><p>Everything happening in campus sport.</p></div>
        <nav aria-label="Footer">{links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}</nav>
      </div>
    </footer>
  );
}
