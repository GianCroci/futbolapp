import { useFormationStore } from '../../store/formationStore';
export function FormationPagination({ teamId }: { teamId: string }) {
  const { nextCursor, isLoadingMore, fetchFormations, error } = useFormationStore();
  return <div className="mt-5">{error && <div className="notice-error">{error}</div>}{nextCursor && <button className="button-secondary w-full" disabled={isLoadingMore} onClick={() => fetchFormations(teamId, true)}>{isLoadingMore ? 'Cargando…' : 'Cargar más formaciones'}</button>}</div>;
}
