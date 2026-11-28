import { useCallback, useEffect, useState } from 'react';
import type { AccountPlanUsage } from '@futbolapp/contracts';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, Shield, CalendarDays, Dumbbell, ClipboardList } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { TeamCard } from '../components/teams/TeamCard';
import { TeamForm } from '../components/teams/TeamForm';
import { AccountPlanCard } from '../components/teams/AccountPlanCard';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useTeamStore } from '../store/teamStore';
import { useAuth } from '../hooks/useAuth';
import { Team, FixtureEntry, TrainingSession, Formation } from '../types';
import api, { errorMessage } from '../services/api';
import { calendarDate, today } from '../utils/dates';

export interface Overview {
  teams: Team[];
  fixtures: (FixtureEntry & { team: { name: string } })[];
  sessions: (TrainingSession & { team?: { name: string } | null })[];
  drafts: (Formation & { team: { name: string } })[];
}
export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { teams, isLoading, error, fetchTeams, createTeam, updateTeam, deleteTeam } =
    useTeamStore();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewError, setOverviewError] = useState('');
  const [form, setForm] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState<Team | null>(null);
  const [busy, setBusy] = useState(false);
  const [planUsage, setPlanUsage] = useState<AccountPlanUsage | null>(null);
  const [planError, setPlanError] = useState(false);
  const refreshPlan = useCallback(async () => {
    try {
      const { data } = await api.get<AccountPlanUsage>('/auth/plan');
      setPlanUsage(data);
      setPlanError(false);
    } catch {
      setPlanUsage(null);
      setPlanError(true);
    }
  }, []);
  useEffect(() => {
    void refreshPlan();
  }, [refreshPlan]);
  useEffect(() => {
    void fetchTeams();
    api
      .get<Overview>('/workspace/overview', { params: { from: today() } })
      .then((r) => setOverview(r.data))
      .catch((e) => setOverviewError(errorMessage(e)));
  }, [fetchTeams]);
  const nextMatch = overview?.fixtures
    .filter(
      (f) =>
        f.scoreHome == null && f.scoreAway == null && (!f.date || f.date.slice(0, 10) >= today()),
    )
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))[0];
  const nextTraining = overview?.sessions.find((s) => s.date.slice(0, 10) >= today());
  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <p className="eyebrow">LA SEMANA SE PREPARA ACÁ</p>
          <h1>Tu mesa de trabajo.</h1>
          <p>Buen día, {user?.name?.split(' ')[0] || 'profe'}. Dale forma a lo que viene.</p>
        </div>
        <button
          className="button-primary"
          disabled={!!planUsage && planUsage.teamsUsed >= planUsage.teamLimit}
          onClick={() => {
            setEditing(null);
            setForm(true);
          }}
        >
          <Plus size={18} />
          Crear equipo
        </button>
      </div>
      {planUsage && <AccountPlanCard usage={planUsage} />}
      {planError && (
        <p className="mb-4 text-sm text-slate-600">
          No pudimos consultar tu cupo.{' '}
          <button className="text-link" onClick={() => void refreshPlan()}>
            Volver a consultar
          </button>
        </p>
      )}
      {(error || overviewError) && (
        <div className="notice-error" role="alert">
          {error || overviewError}
          <button onClick={() => window.location.reload()}>Volver a intentar</button>
        </div>
      )}
      <section className="dashboard-matchday">
        <div className="matchday-main">
          <p className="eyebrow">PRÓXIMO COMPROMISO</p>
          {nextMatch ? (
            <>
              <span className="matchday-date">
                <CalendarDays size={16} />
                {calendarDate(nextMatch.date)} ·{' '}
                {nextMatch.location === 'VISITANTE'
                  ? 'Visitante'
                  : nextMatch.location === 'NEUTRAL'
                    ? 'Cancha neutral'
                    : 'Local'}
              </span>
              <h2>
                {nextMatch.team.name}
                <span>vs.</span>
                {nextMatch.opponent}
              </h2>
              <Link
                className="button-light"
                to={`/teams/${nextMatch.teamId}/formations/new?fixture=${nextMatch.id}`}
              >
                Preparar formación
                <ArrowRight size={17} />
              </Link>
            </>
          ) : (
            <>
              <h2>
                La próxima idea
                <br />
                empieza en tu equipo.
              </h2>
              <p>Cargá un fixture o prepará una formación independiente.</p>
              <a className="button-light" href="#teams">
                Ver mis equipos
                <ArrowRight size={17} />
              </a>
            </>
          )}
        </div>
        <div className="matchday-side">
          <div className="matchday-icon">
            <Dumbbell size={27} />
          </div>
          <p className="eyebrow">PRÓXIMA PRÁCTICA</p>
          <h3>{nextTraining?.name || 'Un entrenamiento con intención.'}</h3>
          <p>
            {nextTraining
              ? `${calendarDate(nextTraining.date)}${nextTraining.team ? ` · ${nextTraining.team.name}` : ''}`
              : 'Diseñá los ejercicios y organizá cada etapa de tu sesión.'}
          </p>
          <Link
            to={nextTraining ? `/entrenamientos/${nextTraining.id}` : '/entrenamientos'}
            className="text-link"
          >
            {nextTraining ? 'Abrir planificación' : 'Planificar entrenamiento'}
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <div className="dashboard-grid">
        <section id="teams">
          <div className="section-heading">
            <div>
              <p className="eyebrow">EL PUNTO DE PARTIDA</p>
              <h2>
                Mis equipos <span className="count-badge">{teams.length}</span>
              </h2>
            </div>
            <Shield size={21} />
          </div>
          {isLoading ? (
            <LoadingSpinner />
          ) : teams.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {teams.map((team) => (
                <TeamCard
                  key={team.id}
                  team={team}
                  onClick={(t) => navigate(`/teams/${t.id}`)}
                  onEdit={(t) => {
                    setEditing(t);
                    setForm(true);
                  }}
                  onDelete={setDeleting}
                />
              ))}
            </div>
          ) : (
            <div className="workspace-empty">
              <Shield size={38} />
              <h3>Tu primer equipo, tu primera idea.</h3>
              <p>Agregá un nombre, cargá el plantel y empezá a preparar la cancha.</p>
              <button className="button-primary" onClick={() => setForm(true)}>
                <Plus size={17} />
                Crear mi equipo
              </button>
            </div>
          )}
        </section>
        <aside>
          <div className="section-heading">
            <div>
              <p className="eyebrow">PARA RETOMAR</p>
              <h2>En preparación</h2>
            </div>
            <ClipboardList size={21} />
          </div>
          <div className="panel p-5">
            {overview?.drafts.length ? (
              overview.drafts.map((draft) => (
                <Link
                  className="draft-row"
                  key={draft.id}
                  to={`/teams/${draft.teamId}/formations/edit/${draft.id}`}
                >
                  <span>
                    <small>{draft.team.name}</small>
                    <strong>{draft.name}</strong>
                  </span>
                  <ArrowRight size={17} />
                </Link>
              ))
            ) : (
              <p className="text-sm text-slate-500 leading-relaxed">
                Tus formaciones en borrador aparecen acá. Podés guardar una idea aunque todavía te
                falten jugadores.
              </p>
            )}
            <Link to="/calendario" className="text-link mt-5">
              Abrir agenda
              <ArrowRight size={16} />
            </Link>
          </div>
        </aside>
      </div>
      <TeamForm
        isOpen={form}
        onClose={() => {
          setForm(false);
          setEditing(null);
        }}
        initialName={editing?.name}
        title={editing ? 'Editar equipo' : 'Crear equipo'}
        onSubmit={async (name) => {
          if (editing) await updateTeam(editing.id, name);
          else {
            try {
              await createTeam(name);
            } finally {
              void refreshPlan();
            }
          }
        }}
      />
      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        title="Eliminar equipo"
        message={`Se eliminará ${deleting?.name} y su información. Esta acción no se puede deshacer.`}
        isLoading={busy}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await deleteTeam(deleting.id);
            void refreshPlan();
            setDeleting(null);
          } finally {
            setBusy(false);
          }
        }}
      />
    </AppLayout>
  );
}
