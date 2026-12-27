export function buildSeries(teams, innings, liveScore) {
  const table = teams.map(team => ({ team, played: 0, won: 0, lost: 0, tied: 0, points: 0 }));
  const matches = [];
  const lastMatch = Math.max(1, Math.ceil(liveScore.innings / 2));
  const byInnings = new Map(innings.map(row => [row.innings, row]));
  for (let number = 1; number <= lastMatch; number++) {
    const first = byInnings.get(number * 2 - 1);
    const second = byInnings.get(number * 2);
    if (!first && number !== lastMatch) continue;
    const chase = second?.score;
    const complete = chase && (chase.runs >= chase.target || chase.wickets >= 10 || chase.legalBalls >= 120);
    const scores = [first, second].map(row => row ? { runs: row.score.runs, wickets: row.score.wickets } : null);
    let winner = null;
    let result = null;
    if (complete) {
      const [home, away] = scores;
      const difference = away.runs - home.runs;
      if (difference > 0) {
        winner = teams[1];
        const remaining = 10 - away.wickets;
        result = winner + ' won by ' + remaining + (remaining === 1 ? ' wicket' : ' wickets');
      } else if (difference < 0) {
        winner = teams[0];
        result = winner + ' won by ' + -difference + (difference === -1 ? ' run' : ' runs');
      } else {
        result = 'Match tied';
      }
      for (const row of table) {
        row.played++;
        if (winner === null) { row.tied++; row.points++; }
        else if (row.team === winner) { row.won++; row.points += 2; }
        else { row.lost++; }
      }
    }
    matches.push({ number, status: complete ? 'completed' : first ? 'live' : 'upcoming', teams, scores, winner, result, startsAt: first?.startedAt ?? null, endsAt: complete ? second.endedAt : null });
  }
  const latest = matches.at(-1);
  if (latest.status !== 'upcoming') matches.push({ number: lastMatch + 1, status: 'upcoming', teams, scores: [null, null], winner: null, result: null, startsAt: null, endsAt: null });
  table.sort((a, b) => b.points - a.points || b.won - a.won);
  return { name: 'India vs Australia T20 Demo Series', simulated: true, teams, matches: matches.slice(-22).reverse(), table };
}
