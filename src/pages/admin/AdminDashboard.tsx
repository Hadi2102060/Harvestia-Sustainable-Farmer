import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Brain, BookMarked, Users, Activity, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useOutletContext } from 'react-router-dom';

interface AdminStats {
  courses: number;
  quizzes: number;
  stories: number;
  posts: number;
  profiles: number;
}

export default function AdminDashboard() {
  const { isAdmin } = useOutletContext<{ isAdmin: boolean }>();
  const [stats, setStats] = useState<AdminStats>({
    courses: 0,
    quizzes: 0,
    stories: 0,
    posts: 0,
    profiles: 0,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = supabase as any;
        const [c, q, s, p, u] = await Promise.all([
          db.from('courses').select('id', { count: 'exact', head: true }),
          db.from('quizzes').select('id', { count: 'exact', head: true }),
          db.from('stories').select('id', { count: 'exact', head: true }),
          db.from('community_posts').select('id', { count: 'exact', head: true }),
          isAdmin ? db.from('profiles').select('id', { count: 'exact', head: true }) : Promise.resolve({ count: 0 }),
        ]);
        if (active) {
          setStats({
            courses: c?.count ?? 0,
            quizzes: q?.count ?? 0,
            stories: s?.count ?? 0,
            posts: p?.count ?? 0,
            profiles: u?.count ?? 0,
          });
        }
      } catch {
        // ignore count errors
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const cards = [
    {
      title: 'Courses & Lessons',
      count: stats.courses,
      desc: 'Create, update, and delete courses and lesson modules',
      to: '/admin/courses',
      icon: BookOpen,
      color: 'text-emerald-600 bg-emerald-500/10',
    },
    {
      title: 'Quizzes & Questions',
      count: stats.quizzes,
      desc: 'Manage quiz banks, options, and passing thresholds',
      to: '/admin/quizzes',
      icon: Brain,
      color: 'text-blue-600 bg-blue-500/10',
    },
    {
      title: 'Story Journey',
      count: stats.stories,
      desc: 'Manage interactive farming stories and chapters',
      to: '/admin/stories',
      icon: BookMarked,
      color: 'text-amber-600 bg-amber-500/10',
    },
    {
      title: 'Community Forum',
      count: stats.posts,
      desc: 'Moderate farmer posts, announcements, and replies',
      to: '/admin/community',
      icon: Users,
      color: 'text-purple-600 bg-purple-500/10',
    },
  ];

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Admin Dashboard Overview</h2>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? 'Manage all Harvestia content, users, community posts, and system health from one place.'
              : 'Manage Harvestia content and community posts from one place.'}
          </p>
        </div>
        {isAdmin && (
          <Link to="/admin/health">
            <Button variant="outline">
              <Activity className="h-4 w-4 mr-2" /> Check System Health
            </Button>
          </Link>
        )}
      </div>

      {isAdmin && (
        <Card className="border-emerald-500/30">
          <CardHeader className="pb-2">
            <CardDescription>Registered users</CardDescription>
            <CardTitle className="text-3xl">{loading ? '—' : stats.profiles}</CardTitle>
          </CardHeader>
          <CardContent><Button variant="outline" onClick={() => navigate('/admin/users')}>Open user directory</Button></CardContent>
        </Card>
      )}

      {/* Top KPI Row */}
      <div className={`grid gap-4 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        {isAdmin && (
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Users</CardDescription>
              <CardTitle className="text-3xl">{loading ? '—' : stats.profiles}</CardTitle>
            </CardHeader>
          </Card>
        )}
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Courses</CardDescription>
            <CardTitle className="text-3xl">{loading ? '—' : stats.courses}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Quizzes</CardDescription>
            <CardTitle className="text-3xl">{loading ? '—' : stats.quizzes}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Stories</CardDescription>
            <CardTitle className="text-3xl">{loading ? '—' : stats.stories}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Forum Posts</CardDescription>
            <CardTitle className="text-3xl">{loading ? '—' : stats.posts}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* CRUD Management Modules */}
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <Card key={c.to} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-lg ${c.color}`}>
                  <c.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {loading ? '...' : `${c.count} items`}
                </span>
              </div>
              <CardTitle className="text-lg pt-2">{c.title}</CardTitle>
              <CardDescription>{c.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Link to={c.to}>
                <Button className="w-full" variant="secondary">
                  Open {c.title} CRUD <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
