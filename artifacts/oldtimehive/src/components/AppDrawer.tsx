import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Home, Settings, User, X } from 'lucide-react';

export interface AppDrawerUser {
  name: string;
  username: string;
  initials: string;
  avatarUrl?: string;
}

export interface AppDrawerProps {
  open: boolean;
  activeRoute?: 'home' | 'profile' | 'settings';
  user?: AppDrawerUser;
  onClose: () => void;
  onNavigate: (route: 'home' | 'profile' | 'settings') => void;
}

const DEFAULT_USER: AppDrawerUser = {
  name: 'Krysti',
  username: 'kiki',
  initials: 'KR',
};

export function AppDrawer({
  open,
  activeRoute = 'home',
  user = DEFAULT_USER,
  onClose,
  onNavigate,
}: AppDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [rendered, setRendered] = useState(open);
  const [animatedIn, setAnimatedIn] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      let frame2 = 0;
      const frame1 = window.requestAnimationFrame(() => {
        frame2 = window.requestAnimationFrame(() => {
          setAnimatedIn(true);
          closeButtonRef.current?.focus();
        });
      });

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          onClose();
        }
      };

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        window.cancelAnimationFrame(frame1);
        window.cancelAnimationFrame(frame2);
        document.body.style.overflow = previousOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }

    setAnimatedIn(false);
    const timeout = window.setTimeout(() => setRendered(false), 240);
    return () => window.clearTimeout(timeout);
  }, [open, onClose]);

  const handleSelectRoute = (route: 'home' | 'profile' | 'settings') => {
    onClose();
    onNavigate(route);
  };

  return (
    <div
      id="app-drawer"
      className={`app-drawer${animatedIn ? ' on' : ''}`}
      hidden={!rendered}
      aria-hidden={!open}
    >
      <button
        type="button"
        id="drawer-scrim"
        className="drawer-scrim"
        aria-label="Close navigation menu"
        onClick={onClose}
      />
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Oldtime navigation"
      >
        <header className="drawer-header">
          <button
            type="button"
            className="drawer-account"
            data-drawer-route="profile"
            onClick={() => handleSelectRoute('profile')}
          >
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} />
            ) : (
              <span className="drawer-account-initials" aria-hidden="true">
                {user.initials}
              </span>
            )}
            <span>
              <b>{user.name}</b>
              <small>@{user.username}</small>
            </span>
            <span className="drawer-chevron" aria-hidden="true">
              <ChevronRight className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
          </button>

          <button
            ref={closeButtonRef}
            type="button"
            id="drawer-close"
            className="drawer-close"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X className="navic h-[18px] w-[18px]" strokeWidth={2.1} />
          </button>
        </header>

        <nav className="drawer-links" aria-label="Account navigation">
          <p className="drawer-label">Quick Navigation</p>
          <button
            type="button"
            className={`drawer-link${activeRoute === 'home' ? ' active' : ''}`}
            data-drawer-route="home"
            onClick={() => handleSelectRoute('home')}
          >
            <Home className="navic" strokeWidth={1.9} />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`drawer-link${activeRoute === 'profile' ? ' active' : ''}`}
            data-drawer-route="profile"
            onClick={() => handleSelectRoute('profile')}
          >
            <User className="navic" strokeWidth={1.9} />
            <span>Profile</span>
          </button>
          <div className="drawer-divider" role="separator" />
          <p className="drawer-label">Preferences</p>
          <button
            type="button"
            className={`drawer-link${activeRoute === 'settings' ? ' active' : ''}`}
            data-drawer-route="settings"
            onClick={() => handleSelectRoute('settings')}
          >
            <Settings className="navic" strokeWidth={1.9} />
            <span>Settings</span>
          </button>
        </nav>

        <footer className="drawer-footer">
          <span>OLDTIME</span>
          <small>Your account and preferences, in one place.</small>
        </footer>
      </aside>
    </div>
  );
}

export default AppDrawer;
