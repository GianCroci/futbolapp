export function PitchPlayerName({ name }: { name: string }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return (
    <strong className="pitch-player-name">
      <span>{first}</span>
      {rest.length > 0 && <span>{rest.join(' ')}</span>}
    </strong>
  );
}
