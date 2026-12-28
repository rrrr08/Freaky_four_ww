import { useState } from 'react';
import useApi from '../../hooks/useApi';
import { formatDate } from '../../src/format';
import { Load } from '../ui';

export default function Overview() {
  const [range, setRange] = useState('month');
  const stats = useApi(`/api/admin/analytics?timeRange=${range}`);
  return (
    <section>
      <div className="toolbar"><h1>Overview</h1><select className="input search" aria-label="Period" value={range} onChange={(e) => setRange(e.target.value)}><option value="week">Last 7 days</option><option value="month">Last month</option><option value="quarter">Last 3 months</option><option value="year">Last year</option></select></div>
      <Load from={stats}>{({ userStats, clubStats, matchStats, activityStats }) => {
        const most = Math.max(1, ...clubStats.popularClubs.map((c) => c.players));
        return <div className="stack">
          <dl className="panel figures">{[['Users', userStats.totalUsers], ['New users', userStats.newUsersThisMonth], ['Clubs', clubStats.totalClubs], ['Results', matchStats.totalMatches], ['Fixtures', matchStats.upcomingMatches]].map(([label, value]) => <div key={label}><dt className="muted">{label}</dt><dd className="price">{value}</dd></div>)}</dl>
          <div className="split">
            <div className="panel"><h2>Newest users</h2><ul className="list">{activityStats.recentRegistrations.map((u) => <li key={u._id} className="row between"><span>{u.name}<br /><span className="muted">{u.email}</span></span><span className="muted">{formatDate(u.createdAt)}</span></li>)}</ul></div>
            <div className="panel stack"><h2>Biggest clubs</h2>{clubStats.popularClubs.map((c) => <div key={c._id} className="club-bar"><span>{c.name}</span><span>{c.players}</span><i style={{ '--share': `${(c.players / most) * 100}%` }} /></div>)}</div>
          </div>
        </div>;
      }}</Load>
    </section>
  );
}
