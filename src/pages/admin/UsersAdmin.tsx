import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserCog, Search, Shield, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (supabase as any)
          .from('profiles')
          .select('id, user_id, display_name, avatar_url, location, farm_type, role, user_type, level, experience_points, created_at')
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data) && active) {
          setUsers(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            data.map((u: any) => ({
              ...u,
              role: u.role || 'user',
              user_type: u.user_type || (u.farm_type?.toLowerCase().includes('student') ? 'student' : 'farmer'),
            }))
          );
        }
      } catch {
        // ignore if columns not migrated yet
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
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" /> User Directory ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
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
