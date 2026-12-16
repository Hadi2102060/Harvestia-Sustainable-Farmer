import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BarChart3, Download, Users, Award, BookOpen, MessageSquare, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { supabase } from '@/integrations/supabase/client';

interface SiteReport {
  totalUsers: number;
  farmers: number;
  students: number;
  admins: number;
  moderators: number;
  courses: number;
  quizzes: number;
  quizAttempts: number;
  certificates: number;
  forumPosts: number;
  reminders: number;
  visitors: number;
  pageViews: number;
}

export default function AnalyticsAdmin() {
  const [report, setReport] = useState<SiteReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const { data, error } = await supabase.rpc('get_admin_analytics');
        if (error) throw error;
        const metrics = data?.[0];
        if (!metrics) throw new Error('Analytics data was not returned.');

        if (active) {
          setReport({
            totalUsers: metrics.total_users,
            farmers: metrics.farmers,
            students: metrics.students,
            admins: metrics.admins,
            moderators: metrics.moderators,
            courses: metrics.courses,
            quizzes: metrics.quizzes,
            quizAttempts: metrics.quiz_attempts,
            certificates: metrics.certificates,
            forumPosts: metrics.forum_posts,
            reminders: metrics.reminders,
            visitors: metrics.visitors,
            pageViews: metrics.page_views,
          });
        }
      } catch (reason) {
        if (active) {
          const message = reason && typeof reason === 'object' && 'message' in reason
            ? String(reason.message)
            : reason instanceof Error ? reason.message : 'Unexpected error while loading analytics.';
          setErrorMessage(message);
          console.error('Could not load admin analytics', reason);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    const refreshInterval = window.setInterval(() => setRefreshKey((key) => key + 1), 30_000);
    return () => window.clearInterval(refreshInterval);
  }, []);

  const chartData = [
    { name: 'Farmers', count: report?.farmers ?? 0 },
    { name: 'Students', count: report?.students ?? 0 },
    { name: 'Courses', count: report?.courses ?? 0 },
    { name: 'Quiz Attempts', count: report?.quizAttempts ?? 0 },
    { name: 'Certificates', count: report?.certificates ?? 0 },
    { name: 'Forum Posts', count: report?.forumPosts ?? 0 },
    { name: 'Site Visitors', count: report?.visitors ?? 0 },
  ];

  const count = (value: number | undefined) => value === undefined ? '—' : value.toLocaleString();

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Registered Users', String(report.totalUsers)],
      ['Farmers', String(report.farmers)],
      ['Students', String(report.students)],
      ['Admins', String(report.admins)],
      ['Moderators', String(report.moderators)],
      ['Courses', String(report.courses)],
      ['Quizzes', String(report.quizzes)],
      ['Quiz Attempts', String(report.quizAttempts)],
      ['Certificates Issued', String(report.certificates)],
      ['Community Posts', String(report.forumPosts)],
      ['Crop Reminders', String(report.reminders)],
      ['Unique Visitors', String(report.visitors)],
      ['Page Views', String(report.pageViews)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `harvestia-site-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Full Site Analytics & Reports</h2>
            <p className="text-sm text-muted-foreground">
              Visitor & user breakdown (Farmers vs Students), learning engagement, and exportable reports
            </p>
          </div>
        </div>
        <Button onClick={exportCsv} variant="outline" disabled={!report || loading}>
          <Download className="h-4 w-4 mr-2" /> Export CSV Report
        </Button>
        <Button onClick={() => setRefreshKey((key) => key + 1)} variant="outline" disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertTitle>Analytics could not be loaded</AlertTitle>
          <AlertDescription>
            {errorMessage}. Check that the latest admin analytics migration is applied and this account has an admin or moderator role.
            <Button variant="link" className="ml-1 h-auto p-0" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Audience & Visitor Breakdown */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
              <Users className="h-4 w-4" /> Registered Users
            </CardDescription>
            <CardTitle className="text-3xl">{count(report?.totalUsers)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unique Site Visitors</CardDescription>
            <CardTitle className="text-3xl">{count(report?.visitors)}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">{count(report?.pageViews)} recorded page views</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>🌾 Farmers</CardDescription>
            <CardTitle className="text-3xl text-emerald-600">{count(report?.farmers)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>🎓 Students</CardDescription>
            <CardTitle className="text-3xl text-blue-600">{count(report?.students)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Award className="h-4 w-4" /> Certificates Issued
            </CardDescription>
            <CardTitle className="text-3xl text-purple-600">{count(report?.certificates)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Engagement Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" /> Courses & Quizzes
            </CardDescription>
            <CardTitle className="text-2xl">
              {count(report?.courses)} Courses / {count(report?.quizzes)} Quizzes
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Total Quiz Attempts: {count(report?.quizAttempts)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" /> Community Activity
            </CardDescription>
            <CardTitle className="text-2xl">{count(report?.forumPosts)} Posts</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Crop Reminders Scheduled: {count(report?.reminders)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Team Roles</CardDescription>
            <CardTitle className="text-2xl">
              {count(report?.admins)} Admins / {count(report?.moderators)} Mods
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Active platform governance
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platform Distribution & Engagement</CardTitle>
          <CardDescription>Live counts from Supabase database</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {report ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="grid h-full place-items-center text-sm text-muted-foreground">
              {loading ? 'Loading analytics…' : 'Analytics data is unavailable. Use Refresh to try again.'}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
