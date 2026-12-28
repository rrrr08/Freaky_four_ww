/** League tables from finished matches: 3 points for a win, 1 for a draw. */
module.exports = (matches) => {
  const sports = {};
  for (const m of matches) {
    const table = sports[m.category] ||= {};
    for (const [team, scored, conceded] of [[m.team1, m.team1_score, m.team2_score], [m.team2, m.team2_score, m.team1_score]]) {
      const row = table[team] ||= { team, played: 0, won: 0, drawn: 0, lost: 0, scored: 0, conceded: 0, points: 0 };
      row.played += 1; row.scored += scored; row.conceded += conceded;
      if (scored > conceded) { row.won += 1; row.points += 3; } else if (scored === conceded) { row.drawn += 1; row.points += 1; } else row.lost += 1;
    }
  }
  return Object.entries(sports).sort(([a], [b]) => a.localeCompare(b)).map(([sport, table]) => ({
    sport,
    rows: Object.values(table).sort((a, b) => b.points - a.points || (b.scored - b.conceded) - (a.scored - a.conceded) || b.scored - a.scored || a.team.localeCompare(b.team))
  }));
};
