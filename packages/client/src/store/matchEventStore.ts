let fetchVersion = 0;
import { create } from 'zustand';
import api from '../services/api';
import { MatchEvent } from '../types';

interface MatchEventState {
  events: MatchEvent[];
  isLoading: boolean;
  error: string | null;
  fetchEvents: (teamId: string, formationId: string) => Promise<void>;
  createEvent: (
    teamId: string,
    formationId: string,
    data: { playerId: string; eventType: string; minute?: number | null },
  ) => Promise<MatchEvent>;
  updateEvent: (
    teamId: string,
    formationId: string,
    eventId: string,
    data: { eventType?: string; minute?: number | null },
  ) => Promise<void>;
  deleteEvent: (teamId: string, formationId: string, eventId: string) => Promise<void>;
  clearEvents: () => void;
}

export const useMatchEventStore = create<MatchEventState>((set) => ({
  events: [],
  isLoading: false,
  error: null,

  clearEvents: () => set({ events: [], error: null }),

  fetchEvents: async (teamId: string, formationId: string) => {
    const version = ++fetchVersion;
    set({ isLoading: true, error: null, events: [] });
    try {
      const response = await api.get(`/formations/${formationId}/events?teamId=${encodeURIComponent(teamId)}`);
      if (version !== fetchVersion) return;
      set({ events: response.data, isLoading: false });
    } catch (error: unknown) {
      if (version !== fetchVersion) return;
      const message = error instanceof Error ? error.message : 'Error al cargar eventos';
      set({ error: message, isLoading: false });
    }
  },

  createEvent: async (teamId, formationId, data) => {
    const response = await api.post(`/formations/${formationId}/events?teamId=${encodeURIComponent(teamId)}`, data);
    set((state) => ({ events: [...state.events, response.data] }));
    return response.data;
  },

  updateEvent: async (teamId, formationId, eventId, data) => {
    const response = await api.put(
      `/events/${eventId}?teamId=${encodeURIComponent(teamId)}&formationId=${encodeURIComponent(formationId)}`,
      data,
    );
    set((state) => ({
      events: state.events.map((e) => (e.id === eventId ? response.data : e)),
    }));
  },

  deleteEvent: async (teamId, formationId, eventId) => {
    await api.delete(`/events/${eventId}?teamId=${encodeURIComponent(teamId)}&formationId=${encodeURIComponent(formationId)}`);
    set((state) => ({
      events: state.events.filter((e) => e.id !== eventId),
    }));
  },
}));

window.addEventListener('futbolapp:logout', () => {
  fetchVersion++;
  useMatchEventStore.setState(useMatchEventStore.getInitialState(), true);
});
