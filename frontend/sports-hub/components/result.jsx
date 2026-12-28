import { useState } from 'react';
import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { formatDate } from '../src/format';
import { Chips, Fixtures, Load, PageHead } from './ui';

const byMonth = (list) => Object.entries(list.reduce((months, match) => {
  const month = formatDate(match.date, { month: 'long', year: 'numeric' });
  (months[month] ||= []).push(match);
  return months;
}, {}));

export default function Result() {
  const [sport, setSport] = useState('All Sports');
  const [time, setTime] = useState('All time');
  const all = useApi('/api/matches');
  const results = useApi(`/api/result?${new URLSearchParams({ sport, time })}`);
  const sports = ['All Sports', ...new Set((all.data || []).map((m) => m.category))];
  return (
    <>
      <PageHead sport="football" title="Results">Every finished match, newest first.</PageHead>
      <section className="section wrap">
        <div className="toolbar">
          <Chips label="Sport" options={sports} value={sport} onChange={setSport} />
          <div className="row"><Link className="link" to="/table">League tables</Link><select className="input" style={{ width: 170 }} aria-label="Period" value={time} onChange={(e) => setTime(e.target.value)}><option>All time</option><option>This Season</option><option>This Month</option></select></div>
        </div>
        <Load from={results} empty="No results for these filters.">{(list) => byMonth(list).map(([month, matches]) => (
          <div key={month} style={{ marginBottom: '2.5rem' }}><h2 style={{ marginBottom: '1.1rem' }}>{month}</h2><Fixtures matches={matches} /></div>))}</Load>
      </section>
    </>
  );
}
