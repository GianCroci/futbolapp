let fetchVersion = 0;
import { create } from 'zustand';
import api from '../services/api';
import { Player } from '../types';

interface PlayerState {
  players: Player[];
  isLoading: boolean;
  error: string | null;
  fetchPlayers: (teamId: string, positions?: string[]) => Promise<void>;
  createPlayer: (
    teamId: string,
    data: { name: string; position: string; dorsal?: number | null },
  ) => Promise<void>;
  updatePlayer: (
    teamId: string,
    playerId: string,
    data: { name?: string; position?: string; dorsal?: number | null },
  ) => Promise<void>;
  deletePlayer: (teamId: string, playerId: string) => Promise<void>;
  clearError: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  players: [],
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchPlayers: async (teamId: string, positions?: string[]) => {
    const version = ++fetchVersion;
    set({ isLoading: true, error: null, players: [] });
    try {
      const params: Record<string, string> = {};
      if (positions && positions.length > 0) {
        params.position = positions.join(',');
      }
      const response = await api.get(`/teams/${teamId}/players`, { params });
      if (version !== fetchVersion) return;
      set({ players: response.data, isLoading: false });
    } catch (error: unknown) {
      if (version !== fetchVersion) return;
      const message = error instanceof Error ? error.message : 'Error al cargar jugadores';
      set({ error: message, isLoading: false });
    }
  },

  createPlayer: async (teamId, data) => {
    const response = await api.post(`/teams/${teamId}/players`, data);
    set((state) => ({ players: [...state.players, response.data] }));
  },

  updatePlayer: async (teamId, playerId, data) => {
    const response = await api.put(`/players/${playerId}?teamId=${encodeURIComponent(teamId)}`, data);
    set((state) => ({
      players: state.players.map((p) => (p.id === playerId ? response.data : p)),
    }));
  },

  deletePlayer: async (teamId, playerId) => {
    await api.delete(`/players/${playerId}?teamId=${encodeURIComponent(teamId)}`);
    set((state) => ({
      players: state.players.filter((p) => p.id !== playerId),
    }));
  },
}));

window.addEventListener('futbolapp:logout', () => {
  fetchVersion++;
  usePlayerStore.setState(usePlayerStore.getInitialState(), true);
});
