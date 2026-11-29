let fetchVersion = 0;
import { create } from 'zustand';
import api from '../services/api';
import { Substitution } from '../types';

interface SubstitutionState {
  substitutions: Substitution[];
  isLoading: boolean;
  error: string | null;
  fetchSubstitutions: (teamId: string, formationId: string) => Promise<void>;
  createSubstitution: (
    teamId: string,
    formationId: string,
    data: { playerOutId: string; playerInId: string; minute: number },
  ) => Promise<Substitution>;
  deleteSubstitution: (
    teamId: string,
    formationId: string,
    substitutionId: string,
  ) => Promise<void>;
  clearSubstitutions: () => void;
}

export const useSubstitutionStore = create<SubstitutionState>((set) => ({
  substitutions: [],
  isLoading: false,
  error: null,

  clearSubstitutions: () => set({ substitutions: [], error: null }),

  fetchSubstitutions: async (teamId: string, formationId: string) => {
    const version = ++fetchVersion;
    set({ isLoading: true, error: null, substitutions: [] });
    try {
      const response = await api.get(`/formations/${formationId}/substitutions?teamId=${encodeURIComponent(teamId)}`);
      if (version !== fetchVersion) return;
      set({ substitutions: response.data, isLoading: false });
    } catch (error: unknown) {
      if (version !== fetchVersion) return;
      const message = error instanceof Error ? error.message : 'Error al cargar sustituciones';
      set({ error: message, isLoading: false });
    }
  },

  createSubstitution: async (teamId, formationId, data) => {
    const response = await api.post(
      `/formations/${formationId}/substitutions?teamId=${encodeURIComponent(teamId)}`,
      data,
    );
    set((state) => ({ substitutions: [...state.substitutions, response.data] }));
    return response.data;
  },

  deleteSubstitution: async (teamId, formationId, substitutionId) => {
    await api.delete(`/substitutions/${substitutionId}?teamId=${encodeURIComponent(teamId)}&formationId=${encodeURIComponent(formationId)}`);
    set((state) => ({
      substitutions: state.substitutions.filter((s) => s.id !== substitutionId),
    }));
  },
}));

window.addEventListener('futbolapp:logout', () => {
  fetchVersion++;
  useSubstitutionStore.setState(useSubstitutionStore.getInitialState(), true);
});
