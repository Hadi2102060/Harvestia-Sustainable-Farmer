import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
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
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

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

export const AdminLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { user, profile, loading, isGuest } = useAuth();
  const [headerProfile, setHeaderProfile] = useState(profile);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const userId = user?.id;

  useEffect(() => setHeaderProfile(profile), [profile]);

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
      setAuthorized(false);
      setChecking(false);
      return () => { active = false };
    }
    setChecking(true);
    void supabase.rpc('is_admin').then(({ data, error }) => {
      if (active) {
        setAuthorized(!error && data === true);
        setChecking(false);
      }
    });
    return () => { active = false };
  }, [user, loading, isGuest]);

  if (loading || checking) return <div className="min-h-screen grid place-items-center">Verifying admin access…</div>;
  if (!authorized) return <Navigate to={user ? '/' : '/auth?redirect=/admin'} replace />;

  const initials = headerProfile?.display_name
    ? headerProfile.display_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'AD';

  const SidebarContent = (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100 border-r border-slate-800 w-64 shrink-0">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-wide">Harvestia Admin</div>
            <div className="text-[11px] text-slate-400">Control Center</div>
          </div>
        </div>
        <button
          type="button"
          className="lg:hidden p-1 text-slate-400 hover:text-white"
          onClick={() => setMobileOpen(false)}
          aria-label="Close admin sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin management" className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
        <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Management
        </div>
        {ADMIN_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span>{item.title}</span>
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-800 p-3">
        <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Account</div>
        <nav aria-label="Admin account" className="mb-3 space-y-1">
          {ADMIN_ACCOUNT_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-900 hover:text-white',
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-full justify-start border-slate-700 bg-slate-900 text-xs text-slate-200 hover:bg-slate-800 hover:text-white"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Main Site
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen self-start lg:block">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Full-width Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 h-16 border-b bg-card px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold text-base sm:text-lg">Admin Portal</h1>
            <Badge variant="secondary" className="hidden sm:inline-flex">
              Full-Width CRUD
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => navigate('/')}>
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Live Site
            </Button>
            <button
              type="button"
              onClick={() => navigate('/admin/profile')}
              className="flex items-center gap-2 rounded-full border bg-background px-2.5 py-1 hover:bg-muted transition-colors"
              title="View Profile"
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
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 w-full overflow-x-hidden p-4 sm:p-6"><Outlet /></main>
        <footer className="border-t px-4 py-2 text-[11px] text-muted-foreground sm:px-6">
          Harvestia Admin · {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
};

export default AdminLayout;
