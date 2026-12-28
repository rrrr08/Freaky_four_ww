import { useState } from 'react';
import useApi from '../hooks/useApi';
import { sportKey } from '../src/sports';
import { Chips, Fixtures, Load, PageHead } from './ui';
import { formatDate } from '../src/format';

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Calender() {
  const events = useApi('/api/events');
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [day, setDay] = useState(null);
  const [sport, setSport] = useState('All');
  const move = (step) => { setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1)); setDay(null); };
  const cells = Array.from({ length: Math.ceil((month.getDay() + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - month.getDay() + 1));

  return (
    <>
      <PageHead sport="tennis" title="Fixtures">Every match, past and planned. Choose a day to see its games.</PageHead>
      <section className="section wrap"><Load from={events} empty="No fixtures yet.">{(all) => {
        const list = all.filter((e) => sport === 'All' || e.category === sport);
        const inMonth = list.filter((e) => { const d = new Date(e.date); return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear(); });
        const shown = day ? list.filter((e) => sameDay(e.date, day)) : inMonth;
        return (
          <div className="stack">
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <div className="cal-nav"><button className="btn ghost" aria-label="Previous month" onClick={() => move(-1)}>←</button>
                <h2 aria-live="polite" style={{ minWidth: '8.5em', textAlign: 'center' }}>{formatDate(month, { month: 'long', year: 'numeric' })}</h2>
                <button className="btn ghost" aria-label="Next month" onClick={() => move(1)}>→</button></div>
              <Chips label="Sport" options={['All', ...new Set(all.map((e) => e.category))]} value={sport} onChange={setSport} />
            </div>
            <div className="cal">
              {weekdays.map((d) => <div className="cal-head" key={d}>{d}</div>)}
              {cells.map((date) => {
                const off = date.getMonth() !== month.getMonth();
                const games = off ? [] : inMonth.filter((e) => sameDay(e.date, date));
                return <button key={date.toISOString()} disabled={off} className={`cal-day ${off ? 'off' : ''} ${sameDay(date, new Date()) ? 'today' : ''}`} aria-pressed={Boolean(day && sameDay(day, date))}
                  aria-label={`${formatDate(date)}, ${games.length} ${games.length === 1 ? 'match' : 'matches'}`} onClick={() => setDay(day && sameDay(day, date) ? null : date)}>
                  <b>{date.getDate()}</b>{games.slice(0, 2).map((g) => <span key={g._id} data-sport={sportKey(g.category)}>{g.category}</span>)}</button>;
              })}
            </div>
            <h2 style={{ marginTop: '1rem' }}>{day ? formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' }) : 'This month'}</h2>
            {shown.length ? <Fixtures matches={shown} /> : <p className="muted">No matches{day ? ' on this day' : ' this month'}.</p>}
          </div>);
      }}</Load></section>
    </>
  );
}
