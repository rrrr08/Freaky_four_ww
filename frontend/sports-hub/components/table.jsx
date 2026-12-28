import { useState } from 'react';
import useApi from '../hooks/useApi';
import { sportKey } from '../src/sports';
import Crest from './Crest';
import { Chips, Load, PageHead } from './ui';

export default function Table() {
  const tables = useApi('/api/standings');
  const [sport, setSport] = useState('');
  return (
    <>
      <PageHead sport={sport || 'football'} title="League tables">Worked out from every finished match. A win is worth 3 points and a draw 1.</PageHead>
      <section className="section wrap"><Load from={tables} empty="No results yet.">{(list) => {
        const current = list.find((t) => t.sport === sport) || list.find((t) => t.sport === 'Football') || list[0];
        return <>
          <div className="toolbar"><Chips label="Sport" options={list.map((t) => t.sport)} value={current.sport} onChange={setSport} /></div>
          <div className="table-scroll"><table className="plain league" data-sport={sportKey(current.sport)}><caption className="sr-only">{current.sport} league table</caption>
            <thead><tr><th scope="col">#</th><th scope="col">Team</th>{[['P', 'Played'], ['W', 'Won'], ['D', 'Drawn'], ['L', 'Lost'], ['+/−', 'Score difference'], ['Pts', 'Points']].map(([short, long]) => <th className="num" scope="col" key={short}><abbr title={long}>{short}</abbr></th>)}</tr></thead>
            <tbody>{current.rows.map((r, i) => <tr key={r.team}><td>{i + 1}</td><th scope="row"><span className="league-team"><Crest name={r.team} />{r.team}</span></th><td className="num">{r.played}</td><td className="num">{r.won}</td><td className="num">{r.drawn}</td><td className="num">{r.lost}</td><td className="num">{r.scored - r.conceded > 0 && '+'}{r.scored - r.conceded}</td><td className="num points">{r.points}</td></tr>)}</tbody></table></div>
        </>;
      }}</Load></section>
    </>
  );
}
