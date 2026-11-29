import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensors,
  useSensor,
  DragEndEvent,
} from '@dnd-kit/core';
import { ArrowLeft, Save, Users, Trash2, RotateCcw, ClipboardList } from 'lucide-react';
import { AppLayout } from '../../layout/AppLayout';
import { FootballPitch } from './FootballPitch';
import { Roster } from './Roster';
import { SlotAssignment } from '../../../store/formationStore';
import { Team, Player, Formation, FixtureEntry } from '../../../types';
import { FORMATION_PRESET_OPTIONS, getPresetPositions } from '../../../utils/formationPresets';
import api, { errorMessage } from '../../../services/api';
import { calendarDate, today } from '../../../utils/dates';
import { useAuthStore } from '../../../store/authStore';
import { useDraft } from '../../../hooks/useDraft';
interface Board {
  name: string;
  formationType: string | null;
  status: 'DRAFT' | 'PLANNED' | 'PLAYED';
  season: string;
  duration: number;
  location: string;
  fixtureEntryId: string;
  matchDate: string;
  opponent: string;
  scoreHome: string;
  scoreAway: string;
  slots: SlotAssignment[];
  substitutes: string[];
}
function positions(type: string | null, count = 11): SlotAssignment[] {
  if (count === 11) return getPresetPositions(type).map((p) => ({ ...p, playerId: null }));
  return Array.from({ length: count }, (_, i) => ({
    slotPosition: i === 0 ? 'GK' : `P${i}`,
    positionX: i === 0 ? 50 : 20 + ((i - 1) % 3) * 30,
    positionY: i === 0 ? 88 : 65 - Math.floor((i - 1) / 3) * 25,
    playerId: null,
  }));
}
const empty: Board = {
  name: '',
  formationType: 'F_4_4_2',
  status: 'DRAFT',
  season: String(new Date().getFullYear()),
  duration: 90,
  location: 'LOCAL',
  fixtureEntryId: '',
  matchDate: '',
  opponent: '',
  scoreHome: '',
  scoreAway: '',
  slots: positions('F_4_4_2'),
  substitutes: [],
};
export function FormationBuilderPage() {
  const { teamId, formationId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const userId = useAuthStore((s) => s.user?.id);
  const [board, setBoard] = useState<Board>(empty);
  const [baseline, setBaseline] = useState('');
  const [version, setVersion] = useState<string | undefined>();
  const [team, setTeam] = useState<Team | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [fixtures, setFixtures] = useState<FixtureEntry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dirty = !!baseline && JSON.stringify(board) !== baseline;
  const draft = useDraft(
    `futbolapp:draft:${userId}:formation:${teamId}:${formationId || 'new'}`,
    board,
    !loading,
    dirty,
    (value) => {
      if (value && Array.isArray(value.slots) && Array.isArray(value.substitutes)) setBoard(value);
    },
  );
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(KeyboardSensor),
  );
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get<Team>(`/teams/${teamId}`),
      api.get<Player[]>(`/teams/${teamId}/players`),
      api.get<{ entries: FixtureEntry[] }>(`/teams/${teamId}/fixtures`),
      formationId
        ? api.get<Formation>(`/formations/${formationId}`, { params: { teamId } })
        : Promise.resolve(null),
    ])
      .then(([t, p, f, saved]) => {
        if (!active) return;
        setTeam(t.data);
        setPlayers(p.data);
        setFixtures(f.data.entries);
        const source = saved?.data;
        setVersion(source?.updatedAt);
        let next: Board = {
          ...empty,
          season: t.data.season || empty.season,
          duration: t.data.matchDuration || 90,
          formationType: t.data.starters && t.data.starters !== 11 ? null : empty.formationType,
          slots: positions(empty.formationType, t.data.starters || 11),
          substitutes: [],
        };
        if (source) {
          next = {
            ...next,
            name: source.name,
            formationType: source.formationType,
            status: source.status || 'DRAFT',
            season: source.season || next.season,
            duration: source.duration || next.duration,
            location: source.location || 'LOCAL',
            fixtureEntryId: source.fixtureEntryId || '',
            matchDate: source.matchDate?.slice(0, 10) || '',
            opponent: source.opponent || '',
            scoreHome: source.scoreHome == null ? '' : String(source.scoreHome),
            scoreAway: source.scoreAway == null ? '' : String(source.scoreAway),
            slots: positions(source.formationType, t.data.starters || 11).map((slot) => {
              const fp = source.players?.find(
                (p) => !p.isSubstitute && p.slotPosition === slot.slotPosition,
              );
              return fp
                ? {
                    ...slot,
                    positionX: fp.positionX,
                    positionY: fp.positionY,
                    playerId: fp.playerId,
                    playerName: fp.player?.name,
                    playerDorsal: fp.player?.dorsal,
                  }
                : slot;
            }),
            substitutes: source.players?.filter((p) => p.isSubstitute).map((p) => p.playerId) || [],
          };
          setPlayers((current) => [
            ...current,
            ...(source.players || [])
              .map((fp) => fp.player)
              .filter((p): p is Player => !!p && !current.some((c) => c.id === p.id)),
          ]);
        } else {
          const fixture = f.data.entries.find((entry) => entry.id === params.get('fixture'));
          if (fixture)
            next = {
              ...next,
              fixtureEntryId: fixture.id,
              matchDate: fixture.date?.slice(0, 10) || '',
              opponent: fixture.opponent,
              location: fixture.location || 'LOCAL',
              name: `vs. ${fixture.opponent}`,
            };
        }
        setBoard(next);
        setBaseline(JSON.stringify(next));
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [teamId, formationId]);
  const patch = (data: Partial<Board>) => setBoard((b) => ({ ...b, ...data }));
  const assigned = new Set([
    ...board.slots.flatMap((s) => (s.playerId ? [s.playerId] : [])),
    ...board.substitutes,
  ]);
  const starterCount = board.slots.filter((s) => s.playerId).length;
  const unassigned = players.filter((player) => !assigned.has(player.id));
  const assign = (player: Player, slot: string) =>
    setBoard((b) => ({
      ...b,
      substitutes: b.substitutes.filter((id) => id !== player.id),
      slots: b.slots.map((s) =>
        s.slotPosition === slot
          ? { ...s, playerId: player.id, playerName: player.name, playerDorsal: player.dorsal }
          : s.playerId === player.id
            ? { ...s, playerId: null, playerName: undefined, playerDorsal: undefined }
            : s,
      ),
    }));
  const choosePlayer = (player: Player) => {
    if (assigned.has(player.id)) return;
    const target = selected || board.slots.find((s) => !s.playerId)?.slotPosition;
    if (target) {
      assign(player, target);
      setSelected(null);
    } else if (board.substitutes.length < (team?.maxSubs ?? 12))
      patch({ substitutes: [...board.substitutes, player.id] });
  };
  const drop = (event: DragEndEvent) => {
    const player = event.active.data.current?.player as Player | undefined;
    if (player && String(event.over?.id).startsWith('slot-'))
      assign(player, String(event.over!.id).slice(5));
  };
  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: board.name,
        expectedUpdatedAt: version,
        formationType: board.formationType,
        status: board.status,
        season: board.season,
        location: board.location,
        duration: board.duration,
        fixtureEntryId: board.fixtureEntryId || null,
        matchDate: board.matchDate || null,
        opponent: board.opponent || null,
        scoreHome: board.scoreHome === '' ? null : Number(board.scoreHome),
        scoreAway: board.scoreAway === '' ? null : Number(board.scoreAway),
        players: [
          ...board.slots
            .filter((s) => s.playerId)
            .map((s) => ({
              playerId: s.playerId,
              positionX: s.positionX,
              positionY: s.positionY,
              slotPosition: s.slotPosition,
              isSubstitute: false,
            })),
          ...board.substitutes.map((id, i) => ({
            playerId: id,
            positionX: 0,
            positionY: 0,
            slotPosition: `sub-${i}`,
            isSubstitute: true,
          })),
        ],
      };
      const response = formationId
        ? await api.put(`/formations/${formationId}`, payload, { params: { teamId } })
        : await api.post(`/teams/${teamId}/formations`, payload);
      setBaseline(JSON.stringify(board));
      draft.clear();
      navigate(`/teams/${teamId}/formations/view/${response.data.id}`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };
  const upcoming = fixtures
    .filter(
      (f) =>
        f.scoreHome == null && f.scoreAway == null && (!f.date || f.date.slice(0, 10) >= today()),
    )
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  if (loading)
    return (
      <AppLayout>
        <div className="workspace-empty">Cargando la pizarra…</div>
      </AppLayout>
    );
  return (
    <AppLayout>
      <Link className="text-link mb-5" to={`/teams/${teamId}`}>
        <ArrowLeft size={16} />
        {team?.name || 'Volver al equipo'}
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">LABORATORIO TÁCTICO · {team?.season}</p>
          <h1>{formationId ? 'Afiná tu idea.' : 'El partido empieza acá.'}</h1>
          <p>Ubicá al plantel, probá un esquema y guardá tu próxima formación.</p>
        </div>
        <button className="button-primary" onClick={save} disabled={saving || !board.name.trim()}>
          <Save size={17} />
          {saving
            ? 'Guardando…'
            : board.status === 'DRAFT'
              ? 'Guardar borrador'
              : 'Guardar formación'}
        </button>
      </div>
      {draft.recovery && (
        <div className="notice-success flex flex-wrap items-center gap-4 mb-5">
          Hay un borrador recuperable en este dispositivo.
          <button className="text-link" onClick={draft.restore}>
            Recuperar
          </button>
          <button className="text-link" onClick={draft.clear}>
            Descartar
          </button>
        </div>
      )}
      {error && (
        <div className="notice-error" role="alert">
          {error}
        </div>
      )}
      <section className="formation-context">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label>
            <span className="field-label">Nombre de la formación</span>
            <input
              className="workspace-input"
              value={board.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="Ej.: Presión alta · fecha 8"
              maxLength={200}
            />
          </label>
          <label>
            <span className="field-label">Partido del fixture (opcional)</span>
            <select
              className="workspace-input"
              value={board.fixtureEntryId}
              onChange={(e) => {
                const f = fixtures.find((f) => f.id === e.target.value);
                patch({
                  fixtureEntryId: e.target.value,
                  ...(f && {
                    opponent: f.opponent,
                    matchDate: f.date?.slice(0, 10) || '',
                    location: f.location || 'LOCAL',
                  }),
                });
              }}
            >
              <option value="">Formación independiente</option>
              {[...upcoming, ...fixtures.filter((f) => !upcoming.some((u) => u.id === f.id))].map(
                (f, i) => (
                  <option key={f.id} value={f.id}>
                    {i === 0 && upcoming[0]?.id === f.id ? 'Próximo · ' : ''}
                    {f.opponent} · {calendarDate(f.date)}
                  </option>
                ),
              )}
            </select>
          </label>
          <label>
            <span className="field-label">Estado</span>
            <select
              className="workspace-input"
              value={board.status}
              onChange={(e) => patch({ status: e.target.value as Board['status'] })}
            >
              <option value="DRAFT">Borrador · puedo dejarlo incompleto</option>
              <option value="PLANNED">Planificada · convocatoria confirmada</option>
              <option value="PLAYED">Jugada · incluir en estadísticas</option>
            </select>
          </label>
        </div>
        <p className="text-[11px] text-slate-500 mt-3">
          El fixture solo completa los datos iniciales. Cada formación conserva su propio resultado
          y podés trabajar sin fixture.
        </p>
        <details className="mt-4">
          <summary className="text-xs font-semibold cursor-pointer">
            Fecha, rival y resultado
          </summary>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            <label>
              <span className="field-label">Rival</span>
              <input
                className="workspace-input"
                value={board.opponent}
                onChange={(e) => patch({ opponent: e.target.value })}
              />
            </label>
            <label>
              <span className="field-label">Fecha</span>
              <input
                className="workspace-input"
                type="date"
                value={board.matchDate}
                onChange={(e) => patch({ matchDate: e.target.value })}
              />
            </label>
            <label>
              <span className="field-label">Localía del equipo</span>
              <select
                className="workspace-input"
                value={board.location}
                onChange={(e) => patch({ location: e.target.value })}
              >
                <option value="LOCAL">Local</option>
                <option value="VISITANTE">Visitante</option>
                <option value="NEUTRAL">Neutral</option>
              </select>
            </label>
            <label>
              <span className="field-label">Duración (minutos)</span>
              <input
                className="workspace-input"
                type="number"
                min={10}
                max={150}
                value={board.duration}
                onChange={(e) => patch({ duration: Number(e.target.value) })}
              />
            </label>
            <label>
              <span className="field-label">Goles local</span>
              <input
                className="workspace-input"
                type="number"
                min={0}
                max={99}
                value={board.scoreHome}
                onChange={(e) => patch({ scoreHome: e.target.value })}
              />
            </label>
            <label>
              <span className="field-label">Goles visitante</span>
              <input
                className="workspace-input"
                type="number"
                min={0}
                max={99}
                value={board.scoreAway}
                onChange={(e) => patch({ scoreAway: e.target.value })}
              />
            </label>
            <label>
              <span className="field-label">Temporada</span>
              <input
                className="workspace-input"
                value={board.season}
                onChange={(e) => patch({ season: e.target.value })}
              />
            </label>
          </div>
        </details>
      </section>
      <DndContext sensors={sensors} onDragEnd={drop}>
        <div className="tactics-workspace formation-builder-grid">
          <section className="formation-board" aria-labelledby="formation-board-title">
            <div className="tactics-toolbar">
              <h2 className="formation-board-title" id="formation-board-title">
                <ClipboardList size={17} />
                Pizarra de juego
              </h2>
              <select
                aria-label="Esquema táctico"
                className="workspace-input !w-auto"
                value={board.formationType || ''}
                disabled={team?.starters !== undefined && team.starters !== 11}
                onChange={(e) => {
                  const ft = e.target.value || null;
                  const nextSlots = positions(ft, team?.starters || 11);
                  const remaining = board.slots.filter((slot) => slot.playerId);
                  // Keep matching roles first, then move every remaining player to a free slot.
                  for (const slot of nextSlots) {
                    const index = remaining.findIndex(
                      (old) => old.slotPosition === slot.slotPosition,
                    );
                    if (index >= 0) {
                      const [old] = remaining.splice(index, 1);
                      Object.assign(slot, {
                        playerId: old.playerId,
                        playerName: old.playerName,
                        playerDorsal: old.playerDorsal,
                      });
                    }
                  }
                  for (const slot of nextSlots.filter((slot) => !slot.playerId)) {
                    const old = remaining.shift();
                    if (old)
                      Object.assign(slot, {
                        playerId: old.playerId,
                        playerName: old.playerName,
                        playerDorsal: old.playerDorsal,
                      });
                  }
                  patch({
                    formationType: ft,
                    slots: nextSlots,
                  });
                }}
              >
                <option value="">Personalizado</option>
                {FORMATION_PRESET_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <FootballPitch
              slots={board.slots}
              selectedSlot={selected}
              onSlotClick={(slot) => setSelected(selected === slot ? null : slot)}
            />
            <div className="p-4 flex justify-between items-center text-xs text-slate-500">
              <span>
                {starterCount}/{team?.starters || 11} titulares · {board.substitutes.length}{' '}
                suplentes
              </span>
              <button
                className="text-link"
                onClick={() => {
                  if (window.confirm('¿Limpiar la cancha y el banco?'))
                    patch({
                      slots: positions(board.formationType, team?.starters || 11),
                      substitutes: [],
                    });
                }}
              >
                <RotateCcw size={14} />
                Limpiar
              </button>
            </div>
          </section>
          <div className="formation-squad">
            <aside
              className="formation-roster panel overflow-hidden self-start"
              aria-labelledby="formation-roster-title"
            >
              <div className="p-4 border-b border-[var(--club-line)]">
                <p className="eyebrow">CON QUIÉNES CONTÁS</p>
                <h2
                  className="font-bold text-lg mt-2 flex gap-2 items-center"
                  id="formation-roster-title"
                >
                  <Users size={18} />
                  El plantel <span className="count-badge">{unassigned.length} sin asignar</span>
                </h2>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {selected
                    ? `Elegí un jugador para ${selected}.`
                    : 'Arrastrá desde los puntos hasta una posición o tocá el nombre para asignar al jugador.'}
                </p>
                {selected && (
                  <button
                    className="text-link mt-3"
                    onClick={() => {
                      patch({
                        slots: board.slots.map((s) =>
                          s.slotPosition === selected
                            ? {
                                ...s,
                                playerId: null,
                                playerName: undefined,
                                playerDorsal: undefined,
                              }
                            : s,
                        ),
                      });
                      setSelected(null);
                    }}
                  >
                    <Trash2 size={14} />
                    Vaciar posición
                  </button>
                )}
              </div>
              <Roster
                players={unassigned}
                searchQuery={search}
                onSearchChange={setSearch}
                onPlayerClick={choosePlayer}
              />
            </aside>
            <section className="formation-bench panel p-4" aria-labelledby="formation-bench-title">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h2 className="font-bold text-sm" id="formation-bench-title">
                  Banco de suplentes
                </h2>
                <span className="count-badge">
                  {board.substitutes.length}/{team?.maxSubs ?? 12}
                </span>
              </div>
              <ul className="divide-y divide-[var(--club-line)]">
                {board.substitutes.map((id) => (
                  <li key={id} className="flex justify-between items-center gap-2 text-xs py-1">
                    <span>{players.find((p) => p.id === id)?.name || 'Jugador archivado'}</span>
                    <button
                      className="icon-button"
                      aria-label={`Quitar suplente: ${players.find((p) => p.id === id)?.name || 'Jugador archivado'}`}
                      onClick={() =>
                        patch({ substitutes: board.substitutes.filter((p) => p !== id) })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
              {!board.substitutes.length && (
                <p className="text-xs text-slate-500">
                  Con el once completo, tocá más jugadores para sumarlos al banco.
                </p>
              )}
            </section>
          </div>
        </div>
      </DndContext>
      {[...assigned].some((id) => {
        const p = players.find((p) => p.id === id);
        return p?.availability && p.availability !== 'AVAILABLE';
      }) && (
        <div className="notice-error mt-5">
          La convocatoria incluye jugadores en duda o no disponibles. Revisá su estado antes de
          confirmar.
        </div>
      )}
      <div className="flex items-center justify-between gap-3 mt-6">
        <span className="text-xs text-slate-500">
          {dirty ? 'Cambios sin guardar · borrador local automático' : 'Sin cambios pendientes'}
        </span>
        <button className="button-primary" onClick={save} disabled={saving || !board.name.trim()}>
          <Save size={17} />
          Guardar {board.status === 'DRAFT' ? 'borrador' : 'formación'}
        </button>
      </div>
    </AppLayout>
  );
}
