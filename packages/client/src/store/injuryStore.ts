let fetchVersion = 0;
import { create } from 'zustand';
import api from '../services/api';
import { Injury, UpdateInjuryPayload } from '../types';

interface InjuryState {
  injuries: Injury[];
  isLoading: boolean;
  error: string | null;
  fetchInjuries: (teamId: string) => Promise<void>;
  createInjury: (teamId: string, data: Partial<Injury>) => Promise<Injury>;
  updateInjury: (teamId: string, id: string, data: UpdateInjuryPayload) => Promise<void>;
  deleteInjury: (teamId: string, id: string) => Promise<void>;
  markRecovered: (teamId: string, id: string) => Promise<void>;
}

export const useInjuryStore = create<InjuryState>((set) => ({
  injuries: [],
  isLoading: false,
  error: null,

  fetchInjuries: async (teamId: string) => {
    const version = ++fetchVersion;
    set({ isLoading: true, error: null, injuries: [] });
    try {
      const response = await api.get<Injury[]>(`/teams/${teamId}/injuries`);
      if (version !== fetchVersion) return;
      set({ injuries: response.data, isLoading: false });
    } catch {
      if (version !== fetchVersion) return;
      set({ error: 'Error al cargar las lesiones', isLoading: false });
    }
  },

  createInjury: async (teamId, data) => {
    const response = await api.post<Injury>(`/teams/${teamId}/injuries`, data);
    set((state) => ({ injuries: [...state.injuries, response.data] }));
    return response.data;
  },

  updateInjury: async (teamId, id, data: UpdateInjuryPayload) => {
    const response = await api.put<Injury>(`/injuries/${id}?teamId=${encodeURIComponent(teamId)}`, data);
    set((state) => ({
      injuries: state.injuries.map((i) => (i.id === id ? response.data : i)),
    }));
  },

  deleteInjury: async (teamId, id) => {
    await api.delete(`/injuries/${id}?teamId=${encodeURIComponent(teamId)}`);
    set((state) => ({ injuries: state.injuries.filter((i) => i.id !== id) }));
  },

  markRecovered: async (teamId, id) => {
    const response = await api.patch<Injury>(`/injuries/${id}/recover?teamId=${encodeURIComponent(teamId)}`);
    set((state) => ({
      injuries: state.injuries.map((i) => (i.id === id ? response.data : i)),
    }));
  },
}));

window.addEventListener('futbolapp:logout', () => {
  fetchVersion++;
  useInjuryStore.setState(useInjuryStore.getInitialState(), true);
});
