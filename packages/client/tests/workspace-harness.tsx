// Test-only entry. Not a Vite production input; no authentication bypass exists in the application.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Auth0Context } from '@auth0/auth0-react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { DashboardPage } from '../src/pages/Dashboard';
import { TeamDetailPage } from '../src/pages/TeamDetail';
import { FormationBuilderPage } from '../src/components/formations/formationBuilder/FormationBuilder';
import { FormationViewPage } from '../src/pages/FormationView';
import { TrainingSessionsPage } from '../src/pages/TrainingSessionsPage';
import { TrainingSessionDetail } from '../src/pages/TrainingSessionDetail';
import ExerciseLibraryPage from '../src/pages/ExerciseLibraryPage';
import CalendarPage from '../src/pages/CalendarPage';
import AdminPage from '../src/pages/AdminPage';
import ProfilePage from '../src/pages/ProfilePage';
import { useAuthStore } from '../src/store/authStore';
import '../src/index.css';

const user = { id: 'user-1', name: 'Martín Castro', email: 'dt@example.test', picture: null };
useAuthStore.setState({ user, accessToken: 'test-only-token', isLoading: false, error: null });
const auth = {
  isAuthenticated: true,
  isLoading: false,
  user: {
    ...user,
    sub:
      new URLSearchParams(window.location.search).get('provider') === 'google'
        ? 'google-oauth2|test'
        : 'auth0|test',
  },
  getAccessTokenSilently: async () => 'test-only-token',
  loginWithRedirect: async () => {},
  logout: async () => {},
};
const screen = new URLSearchParams(window.location.search).get('screen') || '/dashboard';
createRoot(document.getElementById('root')!).render(
  <Auth0Context.Provider value={auth as never}>
    <MemoryRouter initialEntries={[screen]}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="/teams/:teamId" element={<TeamDetailPage />} />
        <Route path="/teams/:teamId/formations/new" element={<FormationBuilderPage />} />
        <Route
          path="/teams/:teamId/formations/edit/:formationId"
          element={<FormationBuilderPage />}
        />
        <Route path="/teams/:teamId/formations/view/:formationId" element={<FormationViewPage />} />
        <Route path="/entrenamientos" element={<TrainingSessionsPage />} />
        <Route path="/entrenamientos/:id" element={<TrainingSessionDetail />} />
        <Route path="/ejercicios" element={<ExerciseLibraryPage />} />
        <Route path="/calendario" element={<CalendarPage />} />
      </Routes>
    </MemoryRouter>
  </Auth0Context.Provider>,
);
