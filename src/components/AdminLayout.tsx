import React, { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, Navigate, useLocation, useOutlet } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Brain,
  BookMarked,
  Users,
  Activity,
  ArrowLeft,
  ShieldCheck,
  Menu,
  X,
  UserCog,
  BarChart3,
  User,
  Lightbulb,
  CalendarDays,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { getAdminPortalRole, type AdminPortalRole } from '@/lib/adminPortalAccess';

const ADMIN_NAV = [
  { title: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { title: 'Site Analytics & Reports', to: '/admin/analytics', icon: BarChart3, end: false },
  { title: 'Course CRUD', to: '/admin/courses', icon: BookOpen, end: false },
  { title: 'Quiz CRUD', to: '/admin/quizzes', icon: Brain, end: false },
  { title: 'Story CRUD', to: '/admin/stories', icon: BookMarked, end: false },
  { title: 'Community CRUD', to: '/admin/community', icon: Users, end: false },
  { title: 'Facts', to: '/admin/facts', icon: Lightbulb, end: false },
  { title: 'Crop Calendar', to: '/admin/crop-calendar', icon: CalendarDays, end: false },
  { title: 'System Health', to: '/admin/health', icon: Activity, end: false },
  { title: 'Documentation', to: '/admin/docs', icon: FileText, end: false },
];

const ADMIN_ACCOUNT_NAV = [
  { title: 'Users & Moderators', to: '/admin/users', icon: UserCog, end: false },
  { title: 'Admin Profile', to: '/admin/profile', icon: User, end: false },
];

const ADMIN_ONLY_PATHS = ['/admin/users', '/admin/profile', '/admin/health'];

function AdminOutletCache({ isAdmin }: { isAdmin: boolean }) {
  const location = useLocation();
  const outlet = useOutlet({ isAdmin });
  const [cachedOutlets, setCachedOutlets] = useState(() => new Map<string, React.ReactNode>([[location.pathname, outlet]]));

  useEffect(() => {
    setCachedOutlets((current) => {
      if (current.has(location.pathname)) return current;
      return new Map(current).set(location.pathname, outlet);
    });
  }, [location.pathname, outlet]);

  const outlets = new Map(cachedOutlets);
  if (!outlets.has(location.pathname)) outlets.set(location.pathname, outlet);

  return (
    <>
      {[...outlets].map(([path, element]) => {
        const isCurrentRoute = path === location.pathname;
        return (
          <div key={path} hidden={!isCurrentRoute}>
            <Suspense fallback={isCurrentRoute ? <div className="grid min-h-[40vh] place-items-center text-sm text-muted-foreground">Loading admin page…</div> : null}>
              {element}
            </Suspense>
          </div>
        );
      })}
    </>
  );
}

export const AdminLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, loading, isGuest } = useAuth();
  const [headerProfile, setHeaderProfile] = useState(profile);
  const [adminRole, setAdminRole] = useState<AdminPortalRole | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const userId = user?.id;

  useEffect(() => setHeaderProfile(profile), [profile]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!userId) return;
    const refreshAdminProfile = () => {
      void supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle()
        .then(({ data }) => { if (data) setHeaderProfile(data); });
    };
    window.addEventListener('profileUpdated', refreshAdminProfile);
    return () => window.removeEventListener('profileUpdated', refreshAdminProfile);
  }, [userId]);

  useEffect(() => {
    let active = true;
    if (loading) return () => { active = false };
    if (!user || isGuest) {
      setAdminRole(null);
      setRoleError(null);
      setChecking(false);
      return () => { active = false };
    }
    setChecking(true);
    setAdminRole(null);
    setRoleError(null);
    void getAdminPortalRole()
      .then((role) => { if (active) setAdminRole(role); })
      .catch((error: unknown) => {
        if (active) setRoleError(error instanceof Error ? error.message : 'Could not verify admin access.');
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false };
  }, [user, loading, isGuest]);

  if (loading || checking) return <div className="min-h-screen grid place-items-center">Verifying admin access…</div>;
  if (!user || isGuest) {
    return <Navigate to="/admin/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }
  if (!adminRole) {
    return (
      <main className="grid min-h-screen place-items-center bg-muted/30 p-4">
        <section className="w-full max-w-lg rounded-2xl border bg-card p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
          <h1 className="mt-4 text-2xl font-bold">Admin access required</h1>
          <p className="mt-2 text-muted-foreground">
            {roleError
              ? `We could not verify this account’s admin access: ${roleError}`
              : 'This account does not have an admin or moderator role. You can still use the public Harvestia site with this account.'}
          </p>
          <Button asChild className="mt-6"><Link to="/">Go to the public site</Link></Button>
        </section>
      </main>
    );
  }
  const isAdmin = adminRole === 'admin';
  const isAdminOnlyPath = ADMIN_ONLY_PATHS.some((path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`),
  );
  if (!isAdmin && isAdminOnlyPath) return <Navigate to="/admin" replace />;

  const initials = headerProfile?.display_name
    ? headerProfile.display_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'AD';
  const visibleAdminNav = isAdmin ? ADMIN_NAV : ADMIN_NAV.filter((item) => item.to !== '/admin/health');
  const visibleAccountNav = isAdmin ? ADMIN_ACCOUNT_NAV : [];
  const activePage = [...visibleAdminNav, ...visibleAccountNav].find((item) =>
    item.end ? location.pathname === item.to : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
  );
  const pageTitle = activePage?.title ?? 'Admin Portal';

  const SidebarContent = (
    <div className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 shadow-xl shadow-slate-950/10">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-400 ring-1 ring-emerald-400/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">Harvestia Admin</div>
            <div className="text-[11px] text-slate-400">Control center</div>
          </div>
        </div>
        <button
          type="button"
          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close admin sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin management" className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
        <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Management
        </div>
        {visibleAdminNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium transition duration-200 ease-out hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                isActive
                  ? 'border-emerald-400/20 bg-emerald-500/15 text-emerald-300 shadow-sm shadow-black/10'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0 opacity-80 transition-opacity group-hover:opacity-100" />
            <span>{item.title}</span>
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-800 p-3">
        {isAdmin && (
          <>
            <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Account</div>
            <nav aria-label="Admin account" className="mb-3 space-y-1">
              {visibleAccountNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => cn(
                    'group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium transition duration-200 ease-out hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                    isActive ? 'border-emerald-400/20 bg-emerald-500/15 text-emerald-300 shadow-sm' : 'text-slate-300 hover:bg-slate-900 hover:text-white',
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.title}</span>
                </NavLink>
              ))}
            </nav>
          </>
        )}
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-full justify-start border-slate-800 bg-slate-900/70 text-xs text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Main Site
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-muted/30 text-foreground lg:flex">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen shrink-0 self-start lg:block">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Close admin menu" className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] animate-in fade-in-0 duration-200" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 animate-in slide-in-from-left duration-200 motion-reduce:animate-none">{SidebarContent}</div>
        </div>
      )}

      {/* Full-width Main Area */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/90 px-4 shadow-sm backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl transition-transform duration-200 active:scale-95 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">Harvestia control center</div>
              <h1 className="truncate text-sm font-semibold sm:text-base">{pageTitle}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm" onClick={() => navigate('/')}>
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Live Site
            </Button>
            <div
              className={cn(
                'flex items-center gap-2 rounded-full border bg-card px-2.5 py-1 shadow-sm',
                isAdmin && 'cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:bg-muted hover:shadow',
              )}
              onClick={isAdmin ? () => navigate('/admin/profile') : undefined}
              onKeyDown={isAdmin ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') navigate('/admin/profile');
              } : undefined}
              role={isAdmin ? 'button' : undefined}
              tabIndex={isAdmin ? 0 : undefined}
              title={isAdmin ? 'View Profile' : undefined}
            >
              <Avatar className="h-7 w-7">
                <AvatarImage src={headerProfile?.avatar_url || undefined} />
                <AvatarFallback className="text-xs bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  {initials || <User className="h-3.5 w-3.5" />}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:inline text-xs font-medium max-w-[140px] truncate">
                {headerProfile?.display_name || user?.email?.split('@')[0] || 'Admin'}
              </span>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 w-full overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <AdminOutletCache key={`${userId}:${adminRole}`} isAdmin={isAdmin} />
        </main>
        <footer className="flex items-center justify-between gap-3 border-t bg-background/70 px-4 py-2 text-[10px] text-muted-foreground sm:px-6">
          <span>Harvestia Admin · {new Date().getFullYear()}</span>
          <span>Secure administrator workspace</span>
        </footer>
      </div>
    </div>
  );
};

export default AdminLayout;
