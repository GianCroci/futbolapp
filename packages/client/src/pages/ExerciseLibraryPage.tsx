import { useEffect, useState } from 'react';
import { BookOpen, Plus, Copy, Trash2, Save, ArrowLeft, Search, Clock, Users } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { FieldEditor } from '../components/training/FieldEditor';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ExerciseTemplate } from '../types';
import api, { errorMessage } from '../services/api';
import { useDraft } from '../hooks/useDraft';
import { useAuthStore } from '../store/authStore';
const newExercise = (): ExerciseTemplate => ({
  id: '',
  userId: '',
  name: '',
  diagram: { items: [] },
  objective: '',
  duration: 15,
  playerCount: 8,
  materials: '',
  tags: [],
  createdAt: '',
  updatedAt: '',
});
export default function ExerciseLibraryPage() {
  const [templates, setTemplates] = useState<ExerciseTemplate[]>([]);
  const [editing, setEditing] = useState<ExerciseTemplate | null>(null);
  const [baseline, setBaseline] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const userId = useAuthStore((s) => s.user?.id);
  const draft = useDraft(
    `futbolapp:draft:${userId}:exercise:${editing?.id || 'new'}`,
    editing,
    !!editing,
    !!editing && JSON.stringify(editing) !== baseline,
    (value) => {
      if (value?.diagram && Array.isArray(value.diagram.items)) setEditing(value);
    },
  );
  const load = () =>
    api
      .get<ExerciseTemplate[]>('/exercise-templates')
      .then((r) => setTemplates(r.data))
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    void load();
  }, []);
  const open = (exercise: ExerciseTemplate) => {
    setEditing(exercise);
    setBaseline(JSON.stringify(exercise));
    setError('');
  };
  const patch = (data: Partial<ExerciseTemplate>) =>
    setEditing((e) => (e ? { ...e, ...data } : null));
  const save = async () => {
    if (!editing) return;
    setBusy(true);
    setError('');
    try {
      let id = editing.id;
      if (!id) {
        const { data } = await api.post<ExerciseTemplate>('/exercise-templates', {
          name: editing.name,
          diagram: editing.diagram,
        });
        id = data.id;
        setEditing((e) => (e ? { ...e, id } : e));
      }
      await api.put(`/workspace/templates/${id}`, editing);
      draft.clear();
      setEditing(null);
      setBaseline('');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <p className="eyebrow">TU REPERTORIO EN LA CANCHA</p>
          <h1>{editing ? 'Diseñá un ejercicio.' : 'Ideas para volver a usar.'}</h1>
          <p>Diagramas, objetivos y materiales para preparar la próxima práctica.</p>
        </div>
        {editing ? (
          <button className="button-primary" onClick={save} disabled={busy || !editing.name.trim()}>
            <Save size={17} />
            {busy ? 'Guardando…' : 'Guardar ejercicio'}
          </button>
        ) : (
          <button className="button-primary" onClick={() => open(newExercise())}>
            <Plus size={17} />
            Crear ejercicio
          </button>
        )}
      </div>
      {error && (
        <div role="alert" className="notice-error">
          {error}
        </div>
      )}
      {editing ? (
        <>
          <button
            className="text-link mb-5"
            onClick={() => {
              if (
                JSON.stringify(editing) === baseline ||
                window.confirm('¿Salir de la edición? El borrador se conserva en este dispositivo.')
              )
                setEditing(null);
            }}
          >
            <ArrowLeft size={15} />
            Volver a la biblioteca
          </button>
          {draft.recovery && (
            <div className="notice-success mb-5 flex gap-3">
              Hay un borrador disponible.
              <button className="text-link" onClick={draft.restore}>
                Recuperar
              </button>
              <button className="text-link" onClick={draft.clear}>
                Descartar
              </button>
            </div>
          )}
          <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-5">
            <section className="panel p-5">
              <FieldEditor
                key={editing.id || 'new'}
                diagram={editing.diagram}
                onChange={(diagram) => patch({ diagram })}
                disabled={busy}
              />
            </section>
            <aside className="panel p-5 space-y-4 self-start">
              <label className="block">
                <span className="field-label">Nombre</span>
                <input
                  className="workspace-input"
                  maxLength={200}
                  value={editing.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="Rondo 4 contra 2"
                />
              </label>
              <label className="block">
                <span className="field-label">Objetivo</span>
                <textarea
                  className="workspace-input"
                  rows={3}
                  maxLength={1000}
                  value={editing.objective || ''}
                  onChange={(e) => patch({ objective: e.target.value })}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="field-label">Minutos</span>
                  <input
                    className="workspace-input"
                    type="number"
                    min={1}
                    max={240}
                    value={editing.duration || 15}
                    onChange={(e) => patch({ duration: Number(e.target.value) })}
                  />
                </label>
                <label>
                  <span className="field-label">Jugadores</span>
                  <input
                    className="workspace-input"
                    type="number"
                    min={1}
                    max={100}
                    value={editing.playerCount || ''}
                    onChange={(e) =>
                      patch({ playerCount: e.target.value ? Number(e.target.value) : null })
                    }
                  />
                </label>
              </div>
              <label className="block">
                <span className="field-label">Materiales</span>
                <textarea
                  className="workspace-input"
                  maxLength={1000}
                  value={editing.materials || ''}
                  onChange={(e) => patch({ materials: e.target.value })}
                  placeholder="Conos, pecheras, pelotas…"
                />
              </label>
              <label className="block">
                <span className="field-label">Etiquetas, separadas por coma</span>
                <input
                  className="workspace-input"
                  value={editing.tags?.join(',') || ''}
                  onChange={(e) => patch({ tags: e.target.value.split(',') })}
                  placeholder="posesión, presión, definición"
                />
              </label>
              <p className="text-xs text-slate-500 leading-relaxed">
                Podés cargar este ejercicio desde “Plantillas” en cualquier entrenamiento.
              </p>
            </aside>
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-2 items-center panel p-3 mb-5">
            <Search size={16} className="text-slate-400" />
            <input
              className="outline-none text-xs w-full"
              placeholder="Buscar por nombre, objetivo o etiqueta"
              aria-label="Buscar ejercicios"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {templates
              .filter((t) =>
                `${t.name} ${t.objective || ''} ${t.tags?.join(' ') || ''}`
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((t) => (
                <article key={t.id} className="panel overflow-hidden">
                  <button className="w-full text-left" onClick={() => open(t)}>
                    <div className="exercise-thumbnail">
                      <svg viewBox="0 0 100 65" aria-label={`Vista previa de ${t.name}`}>
                        <rect
                          x="4"
                          y="4"
                          width="92"
                          height="57"
                          fill="none"
                          stroke="#ffffff55"
                          strokeWidth=".3"
                        />
                        <line x1="50" y1="4" x2="50" y2="61" stroke="#ffffff55" strokeWidth=".3" />
                        <circle
                          cx="50"
                          cy="32.5"
                          r="8"
                          fill="none"
                          stroke="#ffffff55"
                          strokeWidth=".3"
                        />
                        {t.diagram.items?.map((item) => (
                          <g
                            key={item.id}
                            transform={`translate(${item.x},${item.y * 0.65}) rotate(${item.rotation})`}
                          >
                            {item.type === 'arrow' ? (
                              <path
                                d="M0 5V-5M-2-3L0-5L2-3"
                                fill="none"
                                stroke="#d3eb9a"
                                strokeWidth="1"
                              />
                            ) : (
                              <circle
                                r={item.type === 'player' ? 2.5 : 1.6}
                                fill={item.type === 'cone' ? '#e5b06b' : '#ecf5e7'}
                              />
                            )}
                          </g>
                        ))}
                      </svg>
                    </div>
                    <div className="px-5 pt-5">
                      <p className="eyebrow">
                        {t.tags?.filter(Boolean).join(' · ') || 'EJERCICIO'}
                      </p>
                      <h2 className="font-bold text-lg mt-2">{t.name}</h2>
                      <p className="text-xs text-slate-500 leading-relaxed mt-2 line-clamp-2 min-h-8">
                        {t.objective || 'Agregá un objetivo a este ejercicio.'}
                      </p>
                    </div>
                  </button>
                  <div className="p-5 flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex gap-1 items-center">
                      <Clock size={13} />
                      {t.duration || 15}′
                    </span>
                    <span className="flex gap-1 items-center">
                      <Users size={13} />
                      {t.playerCount || '—'}
                    </span>
                    <button
                      className="icon-button ml-auto"
                      disabled={busy}
                      aria-label={`Duplicar ${t.name}`}
                      onClick={() => open({ ...t, id: '', name: `${t.name} · copia` })}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Eliminar ${t.name}`}
                      onClick={() => setDeleting(t.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              ))}
          </div>
          {!templates.length && (
            <div className="workspace-empty">
              <BookOpen size={38} />
              <h3>Construí tu biblioteca de cancha.</h3>
              <p>Guardá tus ejercicios para reutilizarlos en cada sesión.</p>
              <button className="button-primary" onClick={() => open(newExercise())}>
                Crear mi primer ejercicio
              </button>
            </div>
          )}
        </>
      )}
      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        title="Eliminar ejercicio"
        message="Se eliminará de la biblioteca. Los diagramas que ya usaste en entrenamientos se conservan."
        onConfirm={async () => {
          try {
            await api.delete(`/exercise-templates/${deleting}`);
            setDeleting(null);
            await load();
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      />
    </AppLayout>
  );
}
