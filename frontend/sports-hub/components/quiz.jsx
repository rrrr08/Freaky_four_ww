import { useState } from 'react';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import toast from 'react-hot-toast';

export default function Quiz({ onAnswered }) {
  const question = useApi('/api/quiz/random-question');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const answer = async (option) => {
    setBusy(true);
    try {
      setResult({ ...(await post('/api/quiz/answer', { questionId: question.data._id, answer: option })), option });
      onAnswered();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };
  const next = () => { setResult(null); question.reload(); };
  return (
    <div className="panel stack">
      <h3>Quick quiz, 10 points</h3>
      {question.loading && <p className="muted">Loading…</p>}
      {question.error && <p className="muted">{question.error.message}</p>}
      {question.data && !question.error && <>
        <p style={{ fontSize: '1.15rem', fontWeight: 600 }}>{question.data.question}</p>
        {result ? <><p role="status" className={`note ${result.correct ? 'good' : 'error'}`}>{result.correct ? `Correct! ${result.points} points.` : `Not quite. The answer is ${result.correctAnswer}.`}</p><button className="btn" onClick={next}>Next question</button></>
          : <div className="answers">{question.data.options.map((o) => <button key={o} className="btn ghost" disabled={busy} onClick={() => answer(o)}>{o}</button>)}</div>}
      </>}
    </div>
  );
}
