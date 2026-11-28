import { useDraggable } from '@dnd-kit/core';
import { GripVertical, Search } from 'lucide-react';
import { Player } from '../../../types';
interface Props {
  players: Player[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onPlayerClick: (player: Player) => void;
}
function PlayerRow({ player, onClick }: { player: Player; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: player.id,
    data: { player },
  });
  return (
    <div
      className="roster-row"
      style={{ opacity: isDragging ? 0.45 : 1 }}
    >
      <button
        type="button"
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        className="roster-handle"
        data-dragging={isDragging || undefined}
        title={`Arrastrar a ${player.name} a la cancha`}
        aria-label={`Arrastrar a ${player.name}`}
        style={{ touchAction: 'none' }}
      >
        <GripVertical size={18} aria-hidden="true" />
      </button>
      <button type="button" className="roster-player" onClick={onClick}>
        <span className="roster-number">{player.dorsal ?? '—'}</span>
        <span>
          <strong>{player.name}</strong>
          <small>
            {player.position.replaceAll('_', ' ').toLowerCase()}
            {player.availability && player.availability !== 'AVAILABLE'
              ? ' · No disponible / en duda'
              : ''}
          </small>
        </span>
      </button>
    </div>
  );
}
export function Roster({
  players,
  searchQuery,
  onSearchChange,
  onPlayerClick,
}: Props) {
  const filtered = players.filter((p) =>
    `${p.name} ${p.dorsal ?? ''}`.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  return (
    <div className="roster-list">
      <div className="roster-search">
        <Search size={16} />
        <input
          aria-label="Buscar en el plantel"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Nombre o dorsal"
        />
      </div>
      <div className="p-3 space-y-1 overflow-auto max-h-[620px]">
        {filtered.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            onClick={() => onPlayerClick(player)}
          />
        ))}
        {!filtered.length && (
          <p className="p-5 text-xs text-slate-500">
            {players.length ? 'No hay jugadores sin asignar que coincidan con la búsqueda.' : 'No quedan jugadores sin asignar.'}
          </p>
        )}
      </div>
    </div>
  );
}
