import { useState, useEffect, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Goal,
  LayoutDashboard,
  Dumbbell,
  LogOut,
  CalendarDays,
  BookOpen,
  ArrowUpRight,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ConnectionNotice } from '../common/ConnectionNotice';

const links = [
  { to: '/dashboard', label: 'Mesa de trabajo', icon: LayoutDashboard },
  { to: '/calendario', label: 'Agenda', icon: CalendarDays },
  { to: '/entrenamientos', label: 'Entrenamientos', icon: Dumbbell },
  { to: '/ejercicios', label: 'Biblioteca de ejercicios', icon: BookOpen },
  { to: '/perfil', label: 'Mi perfil', icon: UserRound },
];
export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', close);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', close);
    };
  }, [open]);
  return (
    <div className="workspace-shell">
      <ConnectionNotice />
      <a href="#workspace-main" className="skip-link">
        Ir al contenido
      </a>
      <header className="workspace-mobile">
        <Link to="/dashboard">
          <Goal size={23} /> FutbolApp
        </Link>
        <button onClick={() => setOpen(true)} aria-label="Abrir navegación" aria-expanded={open}>
          <Menu />
        </button>
      </header>
      {open && (
        <button
          className="workspace-overlay"
          aria-label="Cerrar navegación"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`workspace-sidebar ${open ? 'is-open' : ''}`}>
        <div className="workspace-brand">
          <Link to="/dashboard">
            <span className="brand-mark">
              <Goal size={25} />
            </span>
            <span>
              FutbolApp<small>CUERPO TÉCNICO</small>
            </span>
          </Link>
          <button
            className="md:hidden"
            onClick={() => setOpen(false)}
            aria-label="Cerrar navegación"
          >
            <X />
          </button>
        </div>
        <div className="nav-caption">TU ESPACIO</div>
        <nav aria-label="Navegación principal">
          {[
            ...links,
            ...(user?.isAdmin
              ? [{ to: '/admin', label: 'Administración', icon: ShieldCheck }]
              : []),
          ].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `workspace-nav ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="status-dot" />
          <span>
            De la idea al campo.<small>Planificá. Probá. Volvé a jugar.</small>
          </span>
          <ArrowUpRight size={18} />
        </div>
        <div className="workspace-account">
          <span className="account-avatar">{(user?.name || 'DT').slice(0, 2).toUpperCase()}</span>
          <span className="min-w-0 flex-1 truncate">
            <strong>{user?.name || 'Mi cuenta'}</strong>
            <small>Tu espacio de trabajo</small>
          </span>
          <button onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <div className="workspace-content">
        <div className="workspace-topline">
          <span>FÚTBOL, CON UNA IDEA.</span>
          <span>
            {new Date().toLocaleDateString('es-AR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </span>
        </div>
        <main id="workspace-main" className="workspace-main">
          {children}
        </main>
        <footer className="workspace-footer">
          FutbolApp <span>Tu próxima decisión empieza acá.</span>
        </footer>
      </div>
    </div>
  );
}
