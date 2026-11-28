interface Match {
  formationType: string | null;
  scoreHome: number | null;
  scoreAway: number | null;
  location: string;
  duration: number;
}
export function summarizeResults(matches: Match[]) {
  const groups = new Map<
    string,
    {
      scheme: string;
      matches: number;
      wins: number;
      draws: number;
      losses: number;
      goalsFor: number;
      goalsAgainst: number;
      pointsPerMatch: number;
    }
  >();
  for (const match of matches) {
    if (match.scoreHome == null || match.scoreAway == null) continue;
    const key = match.formationType || 'Personalizado';
    const row = groups.get(key) || {
      scheme: key,
      matches: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      pointsPerMatch: 0,
    };
    const own = match.location === 'VISITANTE' ? match.scoreAway : match.scoreHome;
    const against = match.location === 'VISITANTE' ? match.scoreHome : match.scoreAway;
    row.matches++;
    row.goalsFor += own;
    row.goalsAgainst += against;
    if (own > against) row.wins++;
    else if (own === against) row.draws++;
    else row.losses++;
    row.pointsPerMatch = Math.round(((row.wins * 3 + row.draws) / row.matches) * 100) / 100;
    groups.set(key, row);
  }
  return [...groups.values()].sort(
    (a, b) => b.pointsPerMatch - a.pointsPerMatch || b.matches - a.matches,
  );
}
