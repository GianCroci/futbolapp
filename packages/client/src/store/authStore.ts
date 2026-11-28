import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setAccessToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isLoading: true,
      error: null,
      setUser: (user) => set({ user }),
      setAccessToken: (token) => set({ accessToken: token }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      logout: () => {
        try {
          localStorage.removeItem('auth_access_token');
        } catch {
          /* Logout also works with storage disabled. */
        }
        set({ user: null, accessToken: null, error: null, isLoading: false });
      },
    }),
    {
      name: 'futbolapp-auth',
      partialize: ({ user }) => ({
        user: user
          ? { id: user.id, name: user.name, email: user.email, picture: user.picture }
          : null,
      }),
    },
  ),
);
