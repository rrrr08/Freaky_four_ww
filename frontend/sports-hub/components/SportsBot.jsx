import { useEffect, useRef, useState } from 'react';
import { post } from '../src/config/api';
import { PageHead } from './ui';

const ideas = ['Plan my first week of 5K training', 'How do I improve my badminton serve?', 'Good warm-up before football?'];

export default function SportsBot() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const log = useRef(null);
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [messages, busy, error]);

  const send = async (value) => {
    const question = value.trim();
    if (!question || busy) return;
    const next = [...messages, { from: 'user', text: question }];
    setMessages(next); setText(''); setError(''); setBusy(true);
    try { const { reply, prepared } = await post('/api/chat', { messages: next.slice(-12) }); setMessages([...next, { from: 'bot', text: reply, prepared }]); }
    catch (e) { setError(e.message); setMessages(messages); setText(question); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead sport="other" title="Ask the coach">An AI coach for training, technique and tactics. It can be wrong, so check anything about injuries with a professional.</PageHead>
      <section className="section wrap">
        <div className="chat">
          <div className="chat-log" ref={log} aria-live="polite">
            {!messages.length && !error && <div className="stack"><p className="muted">Try one of these, or ask your own.</p><div className="chips">{ideas.map((i) => <button className="chip" key={i} onClick={() => send(i)}>{i}</button>)}</div></div>}
            {messages.map((m, i) => <p key={i} className={`bubble ${m.from}`}>{m.text}{m.prepared && <small>Prepared tip. The AI coach isn’t available right now.</small>}</p>)}
            {busy && <p className="bubble">Thinking…</p>}
            {error && <p className="note error" role="alert">{error}</p>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }}><input className="input" aria-label="Your question" placeholder="Ask about training or technique" maxLength="1000" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={busy || !text.trim()}>Send</button></form>
        </div>
      </section>
    </>
  );
}
