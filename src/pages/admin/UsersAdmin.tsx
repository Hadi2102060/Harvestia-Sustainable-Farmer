import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserCog, Search, Shield, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

interface ManagedUser {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  location: string | null;
  farm_type: string | null;
  role: string;
  user_type: string;
  level: number | null;
  experience_points: number | null;
  created_at: string;
}

export default function UsersAdmin() {
  const { toast } = useToast();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const reportUserId = searchParams.get('user');
  const [activity, setActivity] = useState<{ courses: Record<string, any>[]; stories: Record<string, any>[]; games: Record<string, any>[]; certificates: Record<string, any>[] }>({ courses: [], stories: [], games: [], certificates: [] });
  const [activityError, setActivityError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportUserId) return;
    let active = true;
    void Promise.all([
      (supabase as any).from('user_course_progress').select('course_id,progress,completed,started_at,completed_at,courses(title)').eq('user_id', reportUserId),
      (supabase as any).from('user_story_progress').select('chapter_id,progress,status,completed,started_at,story_chapters(title)').eq('user_id', reportUserId),
      (supabase as any).from('user_game_scores').select('game_id,score,high_score,times_played,last_played,mini_games(title)').eq('user_id', reportUserId),
      (supabase as any).from('certificates').select('*').eq('user_id', reportUserId),
    ]).then((results: any[]) => {
      if (!active) return;
      const failed = results.find(result => result.error);
      setActivityError(failed?.error?.message ?? null);
      setActivity({ courses: results[0].data ?? [], stories: results[1].data ?? [], games: results[2].data ?? [], certificates: results[3].data ?? [] });
    });
    return () => { active = false };
  }, [reportUserId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (supabase as any)
          .from('profiles')
          .select('id, user_id, display_name, avatar_url, location, farm_type, role, user_type, level, experience_points, created_at')
          .order('created_at', { ascending: false });
        if (error) throw error;
        if (Array.isArray(data) && active) {
          setUsers(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            data.map((u: any) => ({
              ...u,
              role: u.role || 'user',
              user_type: u.user_type || (u.farm_type?.toLowerCase().includes('student') ? 'student' : 'farmer'),
            }))
          );
        }
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : 'Could not load users. Apply the latest Supabase migrations and check admin role.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateUserField = async (userId: string, field: 'role' | 'user_type', value: string) => {
    setUsers((prev) => prev.map((u) => (u.user_id === userId ? { ...u, [field]: value } : u)));
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ [field]: value })
        .eq('user_id', userId);
      if (error) throw error;
      toast({
        title: 'Updated successfully',
        description: `User ${field === 'role' ? 'role' : 'type'} changed to ${value}`,
      });
    } catch {
      toast({
        title: 'Database update pending',
        description: 'Run the latest SQL migration in Supabase to persist role/type changes.',
        variant: 'destructive',
      });
    }
  };

  const filtered = users.filter((u) => {
    const matchesSearch =
      (u.display_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (u.location || '').toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const adminCount = users.filter((u) => u.role === 'admin').length;
  const modCount = users.filter((u) => u.role === 'moderator').length;
  const farmerCount = users.filter((u) => u.user_type === 'farmer').length;
  const studentCount = users.filter((u) => u.user_type === 'student').length;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <UserCog className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Users, Admins & Moderators</h2>
            <p className="text-sm text-muted-foreground">
              View all registered users, assign Admin/Moderator roles, and manage Farmer/Student profiles
            </p>
          </div>
        </div>
      </div>

      {/* Role & User Type Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Registered Users</CardDescription>
            <CardTitle className="text-3xl">{users.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Admins & Moderators</CardDescription>
            <CardTitle className="text-3xl">
              {adminCount} <span className="text-sm font-normal text-muted-foreground">Admin</span> / {modCount}{' '}
              <span className="text-sm font-normal text-muted-foreground">Mod</span>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Farmers</CardDescription>
            <CardTitle className="text-3xl text-emerald-600">{farmerCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Students</CardDescription>
            <CardTitle className="text-3xl text-blue-600">{studentCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search by name or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
            <SelectItem value="moderator">Moderators</SelectItem>
            <SelectItem value="user">Regular Users</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Users List */}
      {reportUserId && (
        <Card>
          <CardHeader>
            <CardTitle>User Activity Report</CardTitle>
            <CardDescription>{users.find(user => user.user_id === reportUserId)?.display_name || reportUserId}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {activityError && <p role="alert" className="text-sm text-destructive md:col-span-2">Some activity reports could not load. {activityError} Apply the latest Supabase migrations.</p>}
            <div><h3 className="font-semibold">Courses</h3>{activity.courses.map((row, i) => <p key={i} className="text-sm text-muted-foreground">{row.courses?.title || row.course_id} · {row.progress ?? 0}% · {row.completed ? 'Completed' : 'In progress'}</p>)}{!activity.courses.length && <p className="text-sm text-muted-foreground">No course activity</p>}</div>
            <div><h3 className="font-semibold">Story / Game</h3>{activity.stories.map((row, i) => <p key={`s${i}`} className="text-sm text-muted-foreground">{row.story_chapters?.title || row.chapter_id} · {row.progress ?? 0}% · {row.status}</p>)}{activity.games.map((row, i) => <p key={`g${i}`} className="text-sm text-muted-foreground">{row.mini_games?.title || row.game_id} · {row.times_played ?? 0} plays · best {row.high_score ?? row.score}</p>)}{!activity.stories.length && !activity.games.length && <p className="text-sm text-muted-foreground">No story or game activity</p>}</div>
            <div><h3 className="font-semibold">Certificates ({activity.certificates.length})</h3>{activity.certificates.map((row, i) => <p key={i} className="text-sm text-muted-foreground">{row.certificate_name || row.certificate_number || row.id} · {row.issued_date || 'Issued'}</p>)}</div>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" /> User Directory ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            {loadError ? (
              <p role="alert" className="text-sm text-destructive py-6 text-center">User list failed to load. {loadError}</p>
            ) : loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Loading users...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No users found.</p>
          ) : (
            filtered.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-3.5"
              >
                <div className="flex items-center gap-3 min-w-[220px]">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={u.avatar_url || undefined} />
                    <AvatarFallback>
                      {(u.display_name || 'U').slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{u.display_name || 'Unnamed User'}</span>
                      {u.role === 'admin' && (
                        <Badge variant="default" className="text-[10px] gap-1">
                          <Shield className="h-3 w-3" /> Admin
                        </Badge>
                      )}
                      {u.role === 'moderator' && (
                        <Badge variant="secondary" className="text-[10px]">
                          Moderator
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {u.location || 'No location'} • Level {u.level ?? 1} ({u.experience_points ?? 0} XP)
                    </div>
                    <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs">
                      <Link to={`/admin/users?user=${u.user_id}`}>View activity report</Link>
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={u.user_type}
                    onValueChange={(val) => updateUserField(u.user_id, 'user_type', val)}
                  >
                    <SelectTrigger className="w-32 h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="farmer">🌾 Farmer</SelectItem>
                      <SelectItem value="student">🎓 Student</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={u.role}
                    onValueChange={(val) => updateUserField(u.user_id, 'role', val)}
                  >
                    <SelectTrigger className="w-36 h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="moderator">Moderator</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
