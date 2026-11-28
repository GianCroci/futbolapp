import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Home, Telescope } from 'lucide-react';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/Login';
import { CallbackPage } from './pages/Callback';
const DashboardPage = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.DashboardPage })),
);
const TeamDetailPage = lazy(() =>
  import('./pages/TeamDetail').then((m) => ({ default: m.TeamDetailPage })),
);
const FormationHistoryPage = lazy(() =>
  import('./pages/FormationHistory').then((m) => ({ default: m.FormationHistoryPage })),
);
const FormationViewPage = lazy(() =>
  import('./pages/FormationView').then((m) => ({ default: m.FormationViewPage })),
);
const FormationBuilderPage = lazy(() => import('./pages/FormationBuilder'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ExerciseLibraryPage = lazy(() => import('./pages/ExerciseLibraryPage'));
const InvitationPage = lazy(() => import('./pages/InvitationPage'));
const CallupPage = lazy(() => import('./pages/CallupPage'));
const StatsPage = lazy(() => import('./pages/StatsPage').then((m) => ({ default: m.StatsPage })));
const TrainingSessionsPage = lazy(() =>
  import('./pages/TrainingSessionsPage').then((m) => ({ default: m.TrainingSessionsPage })),
);
const TrainingSessionDetail = lazy(() =>
  import('./pages/TrainingSessionDetail').then((m) => ({ default: m.TrainingSessionDetail })),
);
import { LandingFallback } from './components/landing/LandingFallback';

// Code-split: the landing (and its `motion` dependency) loads only when a
// logged-out user hits `/`, keeping `motion` out of the main bundle (SC-LAND-1).
const LandingPage = lazy(() => import('./pages/LandingPage'));

function App() {
  // The Auth0 isLoading/error gate moved into ProtectedRoute so public routes
  // (the `/` landing) paint instantly instead of waiting on Auth0.
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
            Preparando tu espacio…
          </div>
        }
      >
        <Routes>
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calendario"
            element={
              <ProtectedRoute>
                <CalendarPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ejercicios"
            element={
              <ProtectedRoute>
                <ExerciseLibraryPage />
              </ProtectedRoute>
            }
          />
          <Route path="/invitacion/:token" element={<InvitationPage />} />
          <Route path="/convocatoria/:token" element={<CallupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/callback" element={<CallbackPage />} />
          <Route
            path="/"
            element={
              <Suspense fallback={<LandingFallback />}>
                <LandingPage />
              </Suspense>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId"
            element={
              <ProtectedRoute>
                <TeamDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId/formations"
            element={
              <ProtectedRoute>
                <FormationHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId/formations/new"
            element={
              <ProtectedRoute>
                <FormationBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId/formations/edit/:formationId"
            element={
              <ProtectedRoute>
                <FormationBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId/formations/view/:formationId"
            element={
              <ProtectedRoute>
                <FormationViewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId/stats"
            element={
              <ProtectedRoute>
                <StatsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/entrenamientos"
            element={
              <ProtectedRoute>
                <TrainingSessionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/entrenamientos/:id"
            element={
              <ProtectedRoute>
                <TrainingSessionDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={
              <div className="min-h-screen flex items-center justify-center">
                <div className="text-center px-4">
                  <Telescope className="w-16 h-16 text-green-600 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">404</h2>
                  <p className="text-gray-500">Página no encontrada</p>
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 text-green-600 hover:underline mt-4"
                  >
                    <Home className="w-4 h-4" />
                    Volver al inicio
                  </Link>
                </div>
              </div>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
