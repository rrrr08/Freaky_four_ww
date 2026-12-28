import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { Field, Load, PageHead } from './ui';

export default function Reviews() {
  const reviews = useApi('/api/review');
  const { isAuthenticated } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await post('/api/review', { review: text }); setText(''); toast.success('Thanks for your review'); reviews.reload(); }
    catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead sport="badminton" title="Reviews">What students say about playing here.</PageHead>
      <div className="section wrap split">
        <section><Load from={reviews} empty="No reviews yet. Write the first one.">{(list) => <ul className="quotes">{list.map((r) => <li key={r._id}><blockquote>{r.review}</blockquote><p>{r.name}, {r.position}</p></li>)}</ul>}</Load></section>
        <aside className="panel">{isAuthenticated() ? <form className="stack" onSubmit={submit}><h3>Write a review</h3><Field label="Your review"><textarea rows="5" required minLength="10" maxLength="1000" value={text} onChange={(e) => setText(e.target.value)} /></Field><button className="btn" disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button></form>
          : <div className="stack"><h3>Write a review</h3><p>Sign in to share your experience.</p><Link className="btn" to="/login" state={{ from: '/reviews' }}>Sign in</Link></div>}</aside>
      </div>
    </>
  );
}
