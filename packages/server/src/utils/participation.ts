interface Participant {
  playerId: string;
  isSubstitute?: boolean;
}
interface Change {
  playerOutId: string;
  playerInId: string;
  minute: number;
}
interface Event {
  playerId: string;
  eventType: string;
  minute: number | null;
}

/** One calculation for statistics and AI. Minutes are bounded by actual match duration. */
export function participationMinutes(
  players: Participant[],
  changes: Change[],
  events: Event[],
  duration: number,
): Map<string, number> {
  const starts = new Map<string, number>();
  const minutes = new Map(players.map((p) => [p.playerId, 0]));
  for (const player of players) if (!player.isSubstitute) starts.set(player.playerId, 0);
  const timeline = [
    ...changes.map((change) => ({
      minute: change.minute,
      out: change.playerOutId,
      in: change.playerInId,
    })),
    ...events
      .filter((e) => e.eventType === 'RED_CARD' && e.minute != null)
      .map((e) => ({ minute: e.minute!, out: e.playerId, in: '' })),
  ].sort((a, b) => a.minute - b.minute);
  const close = (id: string, minute: number) => {
    const start = starts.get(id);
    if (start != null) {
      minutes.set(id, (minutes.get(id) ?? 0) + Math.max(0, minute - start));
      starts.delete(id);
    }
  };
  for (const entry of timeline) {
    const minute = Math.max(0, Math.min(duration, entry.minute));
    close(entry.out, minute);
    if (entry.in && minutes.has(entry.in) && !starts.has(entry.in)) starts.set(entry.in, minute);
  }
  for (const id of [...starts.keys()]) close(id, duration);
  return minutes;
}
