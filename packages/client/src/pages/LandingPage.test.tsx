import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import LandingPage from './LandingPage';

/**
 * Landing smoke tests (tasks 5.1/5.2/5.4, phase 5). LandingPage is imported
 * directly (not via React.lazy) and rendered inside a MemoryRouter that also
 * declares the authenticated redirect target. Auth0 is mocked per discovery
 * #156; setup.ts stubs IntersectionObserver and matchMedia.
 */
const { mockUseAuth0 } = vi.hoisted(() => ({ mockUseAuth0: vi.fn() }));

vi.mock('@auth0/auth0-react', () => ({
  useAuth0: () => mockUseAuth0(),
}));

// useAuth() syncs the Auth0 profile to the server in the background; stub the
// API client so the authenticated case never issues a real network request.
vi.mock('../services/api', () => ({
  setTokenProvider: vi.fn(),
  errorMessage: () => "Error de conexión",
  default: {
    get: vi.fn().mockResolvedValue({
      data: { id: 'u1', email: 'ana@futbol.app', name: 'Ana', picture: null },
    }),
  },
}));

const mockUser = { id: 'u1', email: 'ana@futbol.app', name: 'Ana', picture: null };

function mockAuth0State(overrides: Record<string, unknown> = {}) {
  mockUseAuth0.mockReturnValue({
    isAuthenticated: false,
    isLoading: false,
    error: null,
    user: null,
    loginWithRedirect: vi.fn(),
    logout: vi.fn(),
    getAccessTokenSilently: vi.fn().mockResolvedValue('fake-access-token'),
    ...overrides,
  });
}

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<div>dashboard stub</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LandingPage (SC-LAND-1, 5, 6, 7, 8, 9, 10, 13)', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isLoading: false,
      error: null,
    });
    mockAuth0State();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders instantly with brand, hero title and sign-in CTA (SC-LAND-1, 5)', () => {
    renderLanding();

    expect(screen.getAllByText('FutbolApp').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', {
        name: 'Tu idea de juego. Tu equipo en orden.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /^iniciar sesión$/i }),
    ).not.toHaveLength(0);
    // No Auth0 loading gate on the landing (SC-LAND-1: instant paint).
    expect(screen.queryByText(/cargando/i)).not.toBeInTheDocument();
  });

  it('presents team, training and analysis capabilities in workflow order', () => {
    renderLanding();

    const entrenamientos = screen.getByRole('heading', { name: 'Entrenamientos' });
    const equipo = screen.getByRole('heading', { name: 'El plantel y tu próximo once.' });
    const datos = screen.getByRole('heading', { name: 'Más contexto para decidir.' });

    expect(equipo.compareDocumentPosition(entrenamientos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(entrenamientos.compareDocumentPosition(datos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    for (const title of ['Entrenamientos', 'El plantel y tu próximo once.', 'Más contexto para decidir.']) {
      const section = screen.getByRole('heading', { name: title }).closest('section');
      expect(section).not.toBeNull();
      expect(within(section!).getAllByRole('heading', { level: 3 }).length).toBeGreaterThanOrEqual(3);
      expect(within(section!).getByText('Vista ilustrativa · Datos ficticios')).toBeInTheDocument();
    }
  });

  it('renders feature cards that describe real features (SC-LAND-9)', () => {
    renderLanding();

    const equipo = screen
      .getByRole('heading', { name: 'El plantel y tu próximo once.' })
      .closest('section')!;

    expect(within(equipo).getByRole('heading', { name: 'Formaciones' })).toBeInTheDocument();
    expect(
      within(equipo).getByText(/Arrastrá jugadores a la cancha/),
    ).toBeInTheDocument();
    expect(within(equipo).getByRole('heading', { name: 'Jugadores' })).toBeInTheDocument();
    expect(within(equipo).getByRole('heading', { name: 'Fixture' })).toBeInTheDocument();
    expect(within(equipo).getByRole('heading', { name: 'Lesiones' })).toBeInTheDocument();
  });

  it('explains the empty-account journey and independent training workspace', () => {
    renderLanding();
    const section = screen.getByRole('heading', { name: '¿Qué te espera al entrar?' }).closest('section')!;
    const steps = within(section).getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent('Iniciá sesión o registrate');
    expect(steps[1]).toHaveTextContent('Creá tu primer equipo');
    expect(steps[2]).toHaveTextContent('Sumá jugadores y armá el once');
    expect(within(section).getByText(/podés usarlo sin crear un equipo/)).toBeInTheDocument();
    expect(screen.getByText(/Tu cuenta empieza con tus propios equipos y datos/)).toBeInTheDocument();
    expect(screen.getByText(/Requiere que el servicio de IA esté configurado/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tu formación en PDF' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cómo empezar' })).toHaveAttribute('href', '#primeros-pasos');
  });

  it('connects both hero and final CTAs to the existing authentication flow', async () => {
    const loginWithRedirect = vi.fn().mockResolvedValue(undefined);
    mockAuth0State({ loginWithRedirect });
    const user = userEvent.setup();
    renderLanding();
    const buttons = screen.getAllByRole('button', { name: /^iniciar sesión$/i });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      button.focus();
      expect(button).toHaveFocus();
      await user.keyboard('{Enter}');
    }
    expect(loginWithRedirect).toHaveBeenCalledTimes(2);
  });

  it('renders the animated previews with their content (SC-LAND-7)', () => {
    renderLanding();

    expect(screen.getByTestId('preview-training')).toBeInTheDocument();
    for (const formation of screen.getAllByTestId('preview-formation')) {
      expect(formation.querySelectorAll('[data-player]')).toHaveLength(11);
    }
    const insights = screen.getByTestId('preview-insights');
    expect(insights.querySelectorAll('[data-bar]')).toHaveLength(8);
  });

  it('renders static content under prefers-reduced-motion (SC-LAND-8)', () => {
    const reduceMedia = {
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList;
    const matchMediaSpy = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue(reduceMedia);

    renderLanding();

    expect(
      screen.getByRole('heading', {
        name: 'Tu idea de juego. Tu equipo en orden.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Entrenamientos' })).toBeInTheDocument();
    expect(screen.getByTestId('preview-training')).toBeInTheDocument();

    matchMediaSpy.mockRestore();
  });

  it('renders the footer with copyright and no login link (SC-LAND-10)', () => {
    renderLanding();

    expect(
      screen.getByText(`© ${new Date().getFullYear()} FutbolApp`),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /iniciar sesión/i }),
    ).not.toBeInTheDocument();
  });

  it('redirects authenticated users to /dashboard without flashing the landing (SC-LAND-2, 13)', () => {
    useAuthStore.setState({
      user: mockUser,
      accessToken: 'stored-token',
      isLoading: false,
      error: null,
    });
    mockAuth0State({
      isAuthenticated: true,
      user: { sub: 'u1', email: mockUser.email, name: mockUser.name },
    });

    renderLanding();

    expect(screen.getByText('dashboard stub')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: 'Tu idea de juego. Tu equipo en orden.',
      }),
    ).not.toBeInTheDocument();
  });
});
