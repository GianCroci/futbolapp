let fetchVersion = 0;
import { create } from 'zustand';
import api from '../services/api';
import { Formation, FormationPlayer } from '../types';

export interface SlotAssignment {
  slotPosition: string;
  positionX: number;
  positionY: number;
  playerId: string | null;
  playerName?: string;
  playerDorsal?: number | null;
}

interface FormationState {
  formations: Formation[];
  currentFormation:
    | (Formation & {
        players: (FormationPlayer & { player: { name: string; dorsal: number | null } })[];
      })
    | null;
  isLoading: boolean;
  error: string | null;
  nextCursor: string | null;
  isLoadingMore: boolean;
  fetchFormations: (teamId: string, append?: boolean) => Promise<void>;
  fetchFormation: (teamId: string, formationId: string) => Promise<void>;
  createFormation: (
    teamId: string,
    data: {
      name: string;
      formationType?: string | null;
      matchDate?: string | null;
      scoreHome?: number | null;
      scoreAway?: number | null;
      opponent?: string | null;
      players: {
        playerId: string;
        positionX: number;
        positionY: number;
        slotPosition: string;
        isSubstitute?: boolean;
        subInMinute?: number | null;
        subOutMinute?: number | null;
      }[];
    },
  ) => Promise<void>;
  updateFormation: (
    teamId: string,
    formationId: string,
    data: {
      name: string;
      formationType?: string | null;
      matchDate?: string | null;
      scoreHome?: number | null;
      scoreAway?: number | null;
      opponent?: string | null;
      players: {
        playerId: string;
        positionX: number;
        positionY: number;
        slotPosition: string;
        isSubstitute?: boolean;
        subInMinute?: number | null;
        subOutMinute?: number | null;
      }[];
    },
  ) => Promise<void>;
  deleteFormation: (teamId: string, formationId: string) => Promise<void>;
  updatePlayerRating: (
    teamId: string,
    formationId: string,
    playerId: string,
    rating: number | null,
  ) => Promise<void>;
  updateComments: (teamId: string, formationId: string, comments: string | null) => Promise<void>;
  clearError: () => void;
}

export const useFormationStore = create<FormationState>((set, get) => ({
  formations: [],
  currentFormation: null,
  isLoading: false,
  error: null,
  nextCursor: null,
  isLoadingMore: false,

  clearError: () => set({ error: null }),

  fetchFormations: async (teamId: string, append = false) => {
    const version = ++fetchVersion;
    set({ isLoading: !append, isLoadingMore: append, error: null, ...(!append && { formations: [], nextCursor: null }) });
    try {
      const response = await api.get(`/teams/${teamId}/formations`, { params: { limit: 24, ...(append && { cursor: get().nextCursor }) } });
      if (version !== fetchVersion) return;
      set({ formations: append ? [...get().formations, ...response.data] : response.data, nextCursor: response.headers['x-next-cursor'] || null, isLoading: false, isLoadingMore: false });
    } catch (error: unknown) {
      if (version !== fetchVersion) return;
      const message = error instanceof Error ? error.message : 'Error al cargar formaciones';
      set({ error: message, isLoading: false, isLoadingMore: false });
    }
  },

  fetchFormation: async (teamId: string, formationId: string) => {
    const version = ++fetchVersion;
    set({ isLoading: true, error: null, currentFormation: null });
    try {
      const response = await api.get(`/formations/${formationId}?teamId=${encodeURIComponent(teamId)}`);
      if (version !== fetchVersion) return;
      set({ currentFormation: response.data, isLoading: false });
    } catch (error: unknown) {
      if (version !== fetchVersion) return;
      const message = error instanceof Error ? error.message : 'Error al cargar la formación';
      set({ error: message, isLoading: false });
    }
  },

  createFormation: async (teamId, data) => {
    const response = await api.post(`/teams/${teamId}/formations`, data);
    set((state) => ({ formations: [response.data, ...state.formations] }));
  },

  updateFormation: async (teamId, formationId, data) => {
    const response = await api.put(`/formations/${formationId}?teamId=${encodeURIComponent(teamId)}`, data);
    set((state) => ({
      formations: state.formations.map((f) => (f.id === formationId ? response.data : f)),
    }));
  },

  deleteFormation: async (teamId, formationId) => {
    await api.delete(`/formations/${formationId}?teamId=${encodeURIComponent(teamId)}`);
    set((state) => ({
      formations: state.formations.filter((f) => f.id !== formationId),
      currentFormation: state.currentFormation?.id === formationId ? null : state.currentFormation,
    }));
  },

  updatePlayerRating: async (teamId, formationId, playerId, rating) => {
    const response = await api.patch(
      `/formations/${formationId}/rating?teamId=${encodeURIComponent(teamId)}&playerId=${encodeURIComponent(playerId)}`,
      { rating },
    );
    set((state) => {
      if (!state.currentFormation || state.currentFormation.id !== formationId) return {};
      return {
        currentFormation: {
          ...state.currentFormation,
          players: state.currentFormation.players.map((fp) =>
            fp.playerId === playerId ? { ...fp, rating: response.data.rating } : fp,
          ),
        },
      } as Partial<FormationState>;
    });
  },

  updateComments: async (teamId, formationId, comments) => {
    const response = await api.patch(`/formations/${formationId}?teamId=${encodeURIComponent(teamId)}`, { comments });
    set(
      (state) =>
        ({
          currentFormation:
            state.currentFormation?.id === formationId
              ? { ...state.currentFormation, comments: response.data.comments }
              : state.currentFormation,
          formations: state.formations.map((f) =>
            f.id === formationId ? { ...f, comments: response.data.comments } : f,
          ),
        }) as Partial<FormationState>,
    );
  },
}));

window.addEventListener('futbolapp:logout', () => {
  fetchVersion++;
  useFormationStore.setState(useFormationStore.getInitialState(), true);
});
