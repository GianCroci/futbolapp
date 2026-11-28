import { ArrowUpRight, Pencil, Shirt, Trash2, Users } from 'lucide-react';
import { Team } from '../../types';
interface Props {
  team: Team;
  onEdit: (t: Team) => void;
  onDelete: (t: Team) => void;
  onClick: (t: Team) => void;
}
export function TeamCard({ team, onEdit, onDelete, onClick }: Props) {
  return (
    <article className="club-card">
      <div className="flex items-start justify-between">
        <span className="club-monogram">
          {team.name
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
            .toUpperCase()}
        </span>
        <div className="flex gap-1">
          <button
            className="icon-button"
            disabled={team.accessRole === 'VIEWER'}
            onClick={() => onEdit(team)}
            aria-label={`Editar ${team.name}`}
          >
            <Pencil size={16} />
          </button>
          <button
            className="icon-button"
            onClick={() => onDelete(team)}
            disabled={!!team.accessRole && team.accessRole !== 'OWNER'}
            aria-label={`Eliminar ${team.name}`}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      <p className="eyebrow mt-5">
        {team.competition || 'Mi equipo'} · {team.season || 'Temporada actual'}
      </p>
      <button className="club-title" onClick={() => onClick(team)}>
        {team.name}
        <ArrowUpRight size={23} />
      </button>
      <div className="club-card-bottom">
        <span>
          <Users size={16} />
          {team._count?.players ?? 0} jugadores
        </span>
        <span>
          <Shirt size={16} />
          {team._count?.formations ?? 0} formaciones
        </span>
      </div>
    </article>
  );
}
