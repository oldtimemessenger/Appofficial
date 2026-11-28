import { useRef, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { AppDrawer } from '@/components/AppDrawer';
import { ErrorBoundary } from '@/components/error-boundary';
import { PostActionBar } from '@/components/PostActionBar';
import { StoryCarousel } from '@/components/StoryCarousel';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Settings from '@/pages/Settings';
import {
  Link,
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

function Home() {
  const [, setLocation] = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const avatarTriggerRef = useRef<HTMLButtonElement>(null);

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    avatarTriggerRef.current?.focus();
  };

  const handleDrawerNavigate = (route: 'home' | 'profile' | 'settings') => {
    if (route === 'home') setLocation('/');
    else if (route === 'profile') setLocation('/profile');
    else setLocation('/settings');
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f5f8] px-4 py-8 text-[#14161a]">
      <div className="mx-auto flex max-w-md flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              ref={avatarTriggerRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation drawer"
              aria-expanded={drawerOpen}
              aria-controls="app-drawer"
              className="drawer-menu-trigger relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#111318] text-xs font-bold text-white shadow-[0_2px_10px_rgba(15,23,42,0.14)] transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              KR
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-[-0.02em]">Oldtime</h1>
              <p className="text-xs font-medium text-[#646b77]">Modern community workspace</p>
            </div>
          </div>
          <Link
            href="/settings"
            className="inline-flex min-h-11 items-center rounded-xl bg-[#14161a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2a2f3a] active:scale-95"
          >
            Settings
          </Link>
        </div>

        <StoryCarousel />

        <article className="flex flex-col gap-3 rounded-[20px] border border-black/[0.065] bg-white px-4 pt-4 pb-2 shadow-[0_2px_14px_rgba(15,23,42,0.045),0_1px_2px_rgba(15,23,42,0.025)]">
          <header className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111318] text-xs font-bold text-white">
              KR
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-semibold leading-tight tracking-[-0.014em] text-[#111318]">
                Krysti
              </p>
              <p className="mt-0.5 truncate text-xs leading-tight text-[#6c727f]">
                @kiki <span aria-hidden="true">·</span> 18m
              </p>
            </div>
          </header>

          <p className="text-[14.5px] leading-[1.46] tracking-[-0.01em] text-[#1c2029]">
            Golden hour coffee run in Philly before tonight&apos;s game.
          </p>

          <div
            className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-gradient-to-br from-[#202632] via-[#344054] to-[#111318]"
            aria-label="Post media preview"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_22%,rgba(255,193,115,0.42),transparent_55%)]" />
            <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-white">
              <div>
                <p className="text-xs font-medium text-white/75">Rittenhouse Square</p>
                <p className="text-sm font-semibold tracking-[-0.015em]">Pre-game espresso stop</p>
              </div>
              <span className="text-xs font-medium text-white/70 tabular-nums">16:42</span>
            </div>
          </div>

          <PostActionBar postId="preview-1" initialLikes={42} initialComments={8} initialShares={5} />
        </article>
      </div>

      <AppDrawer
        open={drawerOpen}
        activeRoute="home"
        onClose={handleCloseDrawer}
        onNavigate={handleDrawerNavigate}
      />
    </div>
  );
}

function ProfilePreview() {
  const [, setLocation] = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#f4f5f8] px-4 py-8 text-[#14161a]">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setLocation('/')}
            className="inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-sm font-semibold text-[#007aff] hover:bg-[#007aff]/10"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation drawer"
            className="drawer-menu-trigger flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#111318] text-xs font-bold text-white shadow-[0_2px_10px_rgba(15,23,42,0.14)]"
          >
            KR
          </button>
        </div>

        <section className="rounded-[22px] border border-black/[0.06] bg-white p-5 text-center shadow-[0_2px_12px_rgba(15,23,42,0.05)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#111318] text-lg font-bold text-white">
            KR
          </div>
          <h1 className="mt-3 text-lg font-bold tracking-[-0.02em]">Krysti</h1>
          <p className="text-xs font-medium text-[#6c727f]">@kiki · Philadelphia</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              href="/settings"
              className="inline-flex min-h-10 items-center rounded-full bg-[#eff1f6] px-4 text-xs font-semibold text-[#111318] hover:bg-[#e5e8f0]"
            >
              Account settings
            </Link>
          </div>
        </section>
      </div>

      <AppDrawer
        open={drawerOpen}
        activeRoute="profile"
        onClose={() => setDrawerOpen(false)}
        onNavigate={(route) => {
          if (route === 'home') setLocation('/');
          else if (route === 'profile') setLocation('/profile');
          else setLocation('/settings');
        }}
      />
    </div>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/profile" component={ProfilePreview} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
