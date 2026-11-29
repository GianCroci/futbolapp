import { create } from 'zustand';
import api, { errorMessage } from '../services/api';
import {
  TrainingSession,
  TrainingStage,
  CreateTrainingSessionPayload,
  UpdateTrainingSessionPayload,
  CreateTrainingStagePayload,
  UpdateTrainingStagePayload,
} from '../types';
interface TrainingState {
  sessions: TrainingSession[];
  nextCursor: string | null;
  currentSession: TrainingSession | null;
  isLoading: boolean;
  pendingSaves: number;
  error: string | null;
  weekFilter: string;
  fetchSessions: (append?: boolean, weekId?: string) => Promise<void>;
  fetchSession: (id: string) => Promise<void>;
  createSession: (data: CreateTrainingSessionPayload) => Promise<TrainingSession>;
  updateSession: (id: string, data: UpdateTrainingSessionPayload) => Promise<boolean>;
  deleteSession: (id: string) => Promise<void>;
  addStage: (id: string, data: CreateTrainingStagePayload) => Promise<void>;
  updateStage: (id: string, stageId: string, data: UpdateTrainingStagePayload) => Promise<void>;
  deleteStage: (id: string, stageId: string) => Promise<void>;
  reorderStages: (id: string, order: string[]) => Promise<void>;
}
let loadVersion = 0;
const queues = new Map<string, Promise<unknown>>();
// Preserve field-save order for a session, including slow requests.
function enqueue<T>(id: string, operation: () => Promise<T>): Promise<T> {
  const next = (queues.get(id) || Promise.resolve()).catch(() => {}).then(operation);
  queues.set(id, next);
  void next
    .finally(() => {
      if (queues.get(id) === next) queues.delete(id);
    })
    .catch(() => {});
  return next;
}
export const useTrainingStore = create<TrainingState>((set, get) => ({
  sessions: [],
  weekFilter: '',
  nextCursor: null,
  currentSession: null,
  isLoading: false,
  pendingSaves: 0,
  error: null,
  fetchSessions: async (append = false, weekId = get().weekFilter) => {
    const version = ++loadVersion;
    set({ weekFilter: weekId });
    set({ isLoading: true, error: null });
    try {
      const { data, headers } = await api.get<TrainingSession[]>('/training-sessions', {
        params: {
          limit: 24,
          ...(weekId && { weekId }),
          ...(append && get().nextCursor ? { cursor: get().nextCursor } : {}),
        },
      });
      if (version !== loadVersion) return;
      set((state) => ({
        sessions: append
          ? [
              ...state.sessions,
              ...data.filter((session) => !state.sessions.some((old) => old.id === session.id)),
            ]
          : data,
        nextCursor: headers?.['x-next-cursor'] || null,
      }));
    } catch (e) {
      if (version === loadVersion) set({ error: errorMessage(e) });
    } finally {
      if (version === loadVersion) set({ isLoading: false });
    }
  },
  fetchSession: async (id) => {
    const version = ++loadVersion;
    set({ isLoading: true, currentSession: null, error: null });
    try {
      const { data } = await api.get<TrainingSession>(`/training-sessions/${id}`);
      if (version === loadVersion) set({ currentSession: data });
    } catch (e) {
      if (version === loadVersion) set({ error: errorMessage(e) });
    } finally {
      if (version === loadVersion) set({ isLoading: false });
    }
  },
  createSession: async (input) => {
    const { data } = await api.post<TrainingSession>('/training-sessions', input);
    set((s) => ({ sessions: [data, ...s.sessions] }));
    return data;
  },
  updateSession: async (id, input) => {
    set((s) => ({ pendingSaves: s.pendingSaves + 1, error: null }));
    try {
      await enqueue(id, async () => {
        const current = get().currentSession;
        const { data } = await api.put<TrainingSession>(`/training-sessions/${id}`, {
          ...input,
          expectedUpdatedAt: current?.id === id ? current.updatedAt : undefined,
        });
        set((s) => ({
          currentSession:
            s.currentSession?.id === id ? { ...s.currentSession, ...data } : s.currentSession,
          sessions: s.sessions.map((session) => (session.id === id ? data : session)),
        }));
      });
      return true;
    } catch (e) {
      set({ error: errorMessage(e) });
      return false;
    } finally {
      set((s) => ({ pendingSaves: Math.max(0, s.pendingSaves - 1) }));
    }
  },
  deleteSession: async (id) => {
    await api.delete(`/training-sessions/${id}`);
    set((s) => ({
      sessions: s.sessions.filter((t) => t.id !== id),
      currentSession: s.currentSession?.id === id ? null : s.currentSession,
    }));
  },
  addStage: async (id, input) => {
    const { data } = await api.post<TrainingStage>(`/training-sessions/${id}/stages`, input);
    if (get().currentSession?.id === id)
      set((s) => ({
        currentSession: {
          ...s.currentSession!,
          stages: [...(s.currentSession!.stages || []), data],
        },
      }));
  },
  updateStage: async (id, stageId, input) => {
    await enqueue(id, async () => {
      const stage = get().currentSession?.stages?.find((stage) => stage.id === stageId);
      const { data } = await api.put<TrainingStage>(`/training-stages/${stageId}?sessionId=${encodeURIComponent(id)}`, {
        ...input,
        expectedUpdatedAt: stage?.updatedAt,
      });
      if (get().currentSession?.id === id)
        set((s) => ({
          currentSession: {
            ...s.currentSession!,
            stages: s.currentSession!.stages?.map((t) => (t.id === stageId ? data : t)),
          },
        }));
    });
  },
  deleteStage: async (id, stageId) => {
    await api.delete(`/training-stages/${stageId}?sessionId=${encodeURIComponent(id)}`);
    if (get().currentSession?.id === id)
      set((s) => ({
        currentSession: {
          ...s.currentSession!,
          stages: s.currentSession!.stages?.filter((t) => t.id !== stageId),
        },
      }));
  },
  reorderStages: async (id, order) => {
    const { data } = await api.patch<TrainingStage[]>(`/training-sessions/${id}/stage-order`, {
      order,
    });
    if (get().currentSession?.id === id)
      set((s) => ({ currentSession: { ...s.currentSession!, stages: data } }));
  },
}));
window.addEventListener('futbolapp:logout', () => {
  loadVersion++;
  useTrainingStore.setState(useTrainingStore.getInitialState(), true);
});
