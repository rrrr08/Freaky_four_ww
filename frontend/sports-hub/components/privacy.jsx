import { Link } from 'react-router-dom';
import { PageHead } from './ui';

export default function Privacy() {
  return (
    <>
      <PageHead sport="other" title="Privacy">What this site stores about you, and why.</PageHead>
      <div className="section wrap article-body stack">
        <h2>Your account</h2><p>We store your name, email address and, if you give them, your mobile number, year and department. Your password is stored in scrambled form, so nobody can read it. We email you a code each time you sign in.</p>
        <h2>What you do here</h2><p>We keep your club membership, turf bookings, predictions, quiz points and reviews. Your name, year and department appear in your club’s squad list. Your name appears on reviews you write and on the prediction leaderboard.</p>
        <h2>Payments</h2><p>Online payments are handled by Stripe. Your card details go straight to Stripe and never reach us.</p>
        <h2>The coach</h2><p>Questions you ask the coach may be sent to Google’s Gemini service to write an answer. We don’t save them. Please don’t include private details.</p>
        <h2>Your browser</h2><p>We save your sign-in and the photos you’ve liked in your browser. Signing out removes your sign-in. We don’t use advertising or tracking cookies. Fonts load from Google and some photos from Unsplash.</p>
        <h2>Seeing or deleting your data</h2><p>You can edit your details on your profile. To get a copy of your data or have your account deleted, <Link className="link" to="/contact">send us a message</Link>.</p>
      </div>
    </>
  );
}
