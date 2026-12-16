import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import React, { Suspense, lazy } from 'react';
import { Layout } from "./components/Layout";
import { AdminLayout } from "./components/AdminLayout";
import { AudioProvider } from "./contexts/AudioContext";
import { PageSkeleton } from "./components/PageSkeleton";
const Index = lazy(() => import('./pages/Index'));
const StoryList = lazy(() => import('./pages/StoryList'));
const StoryJourney = lazy(() => import('./pages/StoryJourney'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const LessonPage = lazy(() => import('./pages/LessonPage'));
const AgriculturalSimulation = lazy(() => import('@/pages/AgriculturalSimulation').then(m => ({ default: m.AgriculturalSimulation })));
const MiniGames = lazy(() => import('./pages/MiniGames'));
const MiniGamesLeaderboard = lazy(() => import('./pages/MiniGamesLeaderboard'));
const Facts = lazy(() => import('./pages/Facts'));
const Quizzes = lazy(() => import('./pages/Quizzes'));
const QuizExam = lazy(() => import('./pages/QuizExam'));
const ChapterContent = lazy(() => import('./pages/ChapterContent'));
const Profile = lazy(() => import('./pages/Profile'));
const Certificates = lazy(() => import('./pages/Certificates'));
const MyResults = lazy(() => import('./pages/MyResults'));
const QuizAdmin = lazy(() => import('./pages/admin/QuizAdmin'));
const CourseAdmin = lazy(() => import('./pages/admin/CourseAdmin'));
const StoryAdmin = lazy(() => import('./pages/StoryAdmin'));
const Auth = lazy(() => import('./pages/Auth'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const NotFound = lazy(() => import('./pages/NotFound'));
const About = lazy(() => import('./pages/About'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Contact = lazy(() => import('./pages/Contact'));
const VerifyCertificate = lazy(() => import('./pages/VerifyCertificate'));
const AdminHealth = lazy(() => import('./pages/admin/AdminHealth'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const CommunityAdmin = lazy(() => import('./pages/admin/CommunityAdmin'));
const UsersAdmin = lazy(() => import('./pages/admin/UsersAdmin'));
const AnalyticsAdmin = lazy(() => import('./pages/admin/AnalyticsAdmin'));
const FactsAdmin = lazy(() => import('./pages/admin/FarmContentAdmin').then(m => ({ default: m.FactsAdmin })));
const CropCalendarAdmin = lazy(() => import('./pages/admin/FarmContentAdmin').then(m => ({ default: m.CropCalendarAdmin })));
const DiseaseScanner = lazy(() => import('./pages/DiseaseScanner'));
const CommunityForum = lazy(() => import('./pages/CommunityForum'));
const CropCalendar = lazy(() => import('./pages/CropCalendar'));
const LivestockGrazing = lazy(() => import('./pages/LivestockGrazing'));
const FieldMapping = lazy(() => import('./pages/FieldMapping'));
const Docs = lazy(() => import('./pages/Docs'));
const DocumentationAdmin = lazy(() => import('./pages/admin/DocumentationAdmin'));

import { useAuth } from "@/hooks/useAuth";
import { useSiteVisit } from "@/hooks/useSiteVisit";

const queryClient = new QueryClient();

function LayoutWrapper() {
  useSiteVisit();
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

function AppContent() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="/admin/login" element={<Auth adminMode />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/" element={<LayoutWrapper />}>
          <Route index element={<Index />} />
          <Route path="story" element={<StoryList />} />
          <Route path="story/:storyId" element={<StoryJourney />} />
          <Route path="story/:storyId/chapters/:chapterId" element={<ChapterContent />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:courseId" element={<CourseDetail />} />
          <Route path="courses/:courseId/lessons/:lessonId" element={<LessonPage />} />
          <Route path="simulation" element={<AgriculturalSimulation />} />
          <Route path="disease-scanner" element={<DiseaseScanner />} />
          <Route path="community" element={<CommunityForum />} />
          <Route path="crop-calendar" element={<CropCalendar />} />
          <Route path="livestock-grazing" element={<LivestockGrazing />} />
          <Route path="field-mapping" element={<FieldMapping />} />
          <Route path="mini-games" element={<MiniGames />} />
          <Route path="mini-games/leaderboard" element={<MiniGamesLeaderboard />} />
          <Route path="facts" element={<Facts />} />
          <Route path="quizzes" element={<Quizzes />} />
          <Route path="quizzes/:quizId" element={<QuizExam />} />
          <Route path="profile" element={<Profile />} />
          <Route path="certificates" element={<Certificates />} />
          <Route path="verify/:code" element={<VerifyCertificate />} />
          <Route path="results" element={<MyResults />} />
          <Route path="about" element={<About />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Dedicated Full-Width Admin Portal */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="quizzes" element={<QuizAdmin />} />
          <Route path="courses" element={<CourseAdmin />} />
          <Route path="stories" element={<StoryAdmin />} />
          <Route path="community" element={<CommunityAdmin />} />
          <Route path="facts" element={<FactsAdmin />} />
          <Route path="crop-calendar" element={<CropCalendarAdmin />} />
          <Route path="users" element={<UsersAdmin />} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="analytics" element={<AnalyticsAdmin />} />
          <Route path="health" element={<AdminHealth />} />
          <Route path="docs" element={<DocumentationAdmin />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

class AppErrorBoundary extends React.Component<React.PropsWithChildren, { error: Error | null }> {
  constructor(props: React.PropsWithChildren) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) { console.error('[AppErrorBoundary]', error, info); }
  render() {
    if (this.state.error) {
      return (
        <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground">Please refresh the page and try again.</p>
          <button
            type="button"
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
            onClick={() => window.location.reload()}
          >
            Refresh page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AudioProvider>
        <Toaster />
        <Sonner />
        <AppErrorBoundary>
          <Suspense fallback={<PageSkeleton />}>
            <AppContent />
          </Suspense>
        </AppErrorBoundary>
      </AudioProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
