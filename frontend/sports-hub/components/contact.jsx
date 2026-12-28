import { useState } from 'react';
import { Link } from 'react-router-dom';
import { post } from '../src/config/api';
import { useAuth } from '../src/AuthContext';
import { Field, PageHead } from './ui';

const questions = [
  ['How do I join a club?', <>Open the club’s page and choose Join club. You can be in one club at a time, and leave whenever you like. <Link className="link" to="/sports-clubs">See the clubs</Link></>],
  ['Can I cancel a turf booking?', <>Yes, from <Link className="link" to="/profile#bookings">your profile</Link>, any time before it starts. If you paid online, send us a message instead so we can arrange a refund.</>],
  ['How do prediction points work?', 'An exact score wins 5 points. The right result and margin wins 3, and the right result alone wins 1. Points are added when the match finishes.'],
  ['My sign-in code hasn’t arrived', 'Check your spam folder, then choose “Send a new code”. Each code lasts 10 minutes.']
];

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', message: '' });
  const [state, setState] = useState({ busy: false, error: '', sent: false });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const submit = async (event) => {
    event.preventDefault(); setState({ busy: true, error: '', sent: false });
    try { await post('/api/contact', form); setState({ busy: false, error: '', sent: true }); setForm({ ...form, message: '' }); }
    catch (e) { setState({ busy: false, error: e.message, sent: false }); }
  };
  return (
    <>
      <PageHead sport="basketball" title="Contact and help">Send the sports office a message, or check the common questions first.</PageHead>
      <div className="section wrap split even">
        <section><h2 style={{ marginBottom: '.75rem' }}>Common questions</h2>{questions.map(([q, a]) => <details className="faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
        <form className="panel stack" onSubmit={submit}><h2>Send a message</h2>
          <Field label="Your name"><input required maxLength="100" autoComplete="name" {...bind('name')} /></Field>
          <Field label="Email"><input type="email" required maxLength="200" autoComplete="email" {...bind('email')} /></Field>
          <Field label="Message"><textarea rows="6" required minLength="10" maxLength="2000" {...bind('message')} /></Field>
          {state.error && <p className="note error" role="alert">{state.error}</p>}{state.sent && <p className="note good" role="status">Your message has been sent.</p>}
          <div><button className="btn" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send message'}</button></div></form>
      </div>
    </>
  );
}
