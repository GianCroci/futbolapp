import { useEffect, useState } from 'react';
import { Printer, Download } from 'lucide-react';
import { PlayerStat } from '../../types';
import { StatsTable } from './StatsTable';
import { StatsCharts } from './StatsCharts';
import { FORMATION_PRESET_OPTIONS } from '../../utils/formationPresets';
import { csvCell, downloadFile } from '../../utils/csv';
import api, { errorMessage } from '../../services/api';
interface Summary {
  played: number;
  seasons: string[];
  results: {
    scheme: string;
    matches: number;
    wins: number;
    draws: number;
    losses: number;
    goalsFor: number;
    goalsAgainst: number;
    pointsPerMatch: number;
  }[];
}
export function StatisticsPanel({ teamId }: { teamId: string }) {
  const [stats, setStats] = useState<PlayerStat[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [filters, setFilters] = useState({
    season: '',
    from: '',
    to: '',
    opponent: '',
    formationType: '',
    participation: '',
  });
  const [per90, setPer90] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const timeout = setTimeout(() => {
      Promise.all([
        api.get<PlayerStat[]>(`/teams/${teamId}/stats`, {
          params: filters,
          signal: controller.signal,
        }),
        api.get<Summary>(`/teams/${teamId}/stats-summary`, {
          params: { season: filters.season || undefined },
          signal: controller.signal,
        }),
      ])
        .then(([s, summary]) => {
          setStats(s.data);
          setSummary(summary.data);
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(errorMessage(e));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 200);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [teamId, filters]);
  const displayed = per90
    ? stats.map((p) => ({
        ...p,
        goals: p.totalMinutes ? Math.round(((p.goals * 90) / p.totalMinutes) * 100) / 100 : 0,
        assists: p.totalMinutes ? Math.round(((p.assists * 90) / p.totalMinutes) * 100) / 100 : 0,
      }))
    : stats;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <p className="eyebrow">DATOS PARA DECIDIR</p>
          <h2 className="text-xl font-bold mt-2">Rendimiento del equipo</h2>
          <p className="text-xs text-slate-500 mt-2">
            Solo formaciones marcadas como jugadas. El fixture conserva sus resultados
            independientes.
          </p>
        </div>
        <div className="flex gap-2 no-print">
          <button className="button-secondary" onClick={() => window.print()}>
            <Printer size={14} />
            Informe / PDF
          </button>
          <button
            className="button-secondary"
            onClick={() =>
              downloadFile(
                'estadisticas.csv',
                [
                  'Jugador,Partidos,Minutos,Goles,Asistencias,Rating',
                  ...stats.map((p) =>
                    [p.playerName, p.appearances, p.totalMinutes, p.goals, p.assists, p.avgRating]
                      .map(csvCell)
                      .join(','),
                  ),
                ].join('\n'),
                'text/csv',
              )
            }
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>
      <div className="panel p-5 grid grid-cols-2 lg:grid-cols-3 gap-3 no-print">
        <label>
          <span className="field-label">Participación</span>
          <select
            className="workspace-input"
            value={filters.participation}
            onChange={(e) => setFilters({ ...filters, participation: e.target.value })}
          >
            <option value="">Todas</option>
            <option value="STARTER">Como titular</option>
            <option value="SUBSTITUTE">Como suplente</option>
          </select>
        </label>
        <label>
          <span className="field-label">Temporada</span>
          <select
            className="workspace-input"
            value={filters.season}
            onChange={(e) => setFilters({ ...filters, season: e.target.value })}
          >
            <option value="">Todas</option>
            {summary?.seasons.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label">Desde</span>
          <input
            className="workspace-input"
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label>
          <span className="field-label">Hasta</span>
          <input
            className="workspace-input"
            type="date"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
        <label>
          <span className="field-label">Rival</span>
          <input
            className="workspace-input"
            value={filters.opponent}
            onChange={(e) => setFilters({ ...filters, opponent: e.target.value })}
            placeholder="Buscar rival"
          />
        </label>
        <label>
          <span className="field-label">Esquema</span>
          <select
            className="workspace-input"
            value={filters.formationType}
            onChange={(e) => setFilters({ ...filters, formationType: e.target.value })}
          >
            <option value="">Todos</option>
            {FORMATION_PRESET_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="notice-error">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-500 p-5">Calculando estadísticas…</p>
      ) : (
        <>
          <StatsCharts stats={stats} />
          <section className="panel overflow-hidden">
            <div className="p-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-sm">
                Detalle individual · {stats.length} jugadores
              </h3>
              <label className="text-xs flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={per90}
                  onChange={(e) => setPer90(e.target.checked)}
                />
                Goles y asistencias por 90 minutos
              </label>
            </div>
            {per90 && (
              <p className="text-xs text-slate-500 px-5 pb-4">
                Las tasas usan los minutos de cada jugador. Compará también la cantidad de partidos;
                las muestras pequeñas pueden distorsionar el rendimiento.
              </p>
            )}
            <StatsTable stats={displayed} />
          </section>
        </>
      )}
      {summary && (
        <section className="panel p-5">
          <p className="eyebrow">COMPARAR ALTERNATIVAS TÁCTICAS</p>
          <h3 className="font-bold text-lg mt-2">Resultados por esquema</h3>
          <p className="text-xs text-slate-500 my-3">
            Muestra de la temporada seleccionada: {summary.played} partidos jugados. Comparación
            descriptiva; los rivales y el contexto también influyen. Este resumen no usa el filtro
            de fechas o rival.
          </p>
          <div className="overflow-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-500 border-b">
                  <th className="py-3">Esquema</th>
                  <th>PJ</th>
                  <th>G / E / P</th>
                  <th>GF / GC</th>
                  <th>Puntos / partido</th>
                </tr>
              </thead>
              <tbody>
                {summary.results.map((r) => (
                  <tr key={r.scheme} className="border-b border-slate-100">
                    <td className="py-3 font-semibold">
                      {FORMATION_PRESET_OPTIONS.find((p) => p.value === r.scheme)?.label ||
                        'Personalizado'}
                    </td>
                    <td>{r.matches}</td>
                    <td>
                      {r.wins} / {r.draws} / {r.losses}
                    </td>
                    <td>
                      {r.goalsFor} / {r.goalsAgainst}
                    </td>
                    <td>{r.pointsPerMatch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!summary.results.length && (
            <p className="text-xs text-slate-500 mt-4">
              Marcá una formación como jugada y cargá su resultado para comparar esquemas.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
