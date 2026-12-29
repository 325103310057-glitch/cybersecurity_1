import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardLayout, PublicLayout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { CourseDetailPage, CoursesPage, LessonPlayerPage } from './pages/CoursesPages';
import { YouTubeHubPage } from './pages/YouTubeHubPage';
import {
  AboutPage,
  CareersPage,
  ContactPage,
  DomainsPage,
  LearningPathsPage,
  ResourcesPage,
  VerifyCertificatePage,
} from './pages/CatalogInfoPages';
import { ChallengesPage, LabsPage } from './pages/LabsAndChallengesPages';
import { ExamAttemptPage, ExamCentrePage } from './pages/ExamsPages';
import {
  StudentCertificatesPage,
  StudentCoursesPage,
  StudentExamsPage,
  StudentNotificationsPage,
  StudentOverviewPage,
  StudentProfilePage,
  StudentRoadmapPage,
  StudentSavedPage,
} from './pages/StudentDashboardPages';
import {
  AdminAnnouncementsPage,
  AdminAuditPage,
  AdminOverviewPage,
  AdminSettingsPage,
  AdminUsersPage,
  AdminYouTubePage,
} from './pages/AdminDashboardPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1 },
  },
});

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#101010] text-[#C7A875] flex items-center justify-center text-sm">
        Verifying session...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, authReady } = useAuth();
  if (loading || !authReady) {
    return (
      <div className="min-h-screen bg-[#101010] text-[#C7A875] flex items-center justify-center text-sm">
        Verifying privileges...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
              {/* Public Layout Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/paths" element={<LearningPathsPage />} />
                <Route path="/domains" element={<DomainsPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:courseId" element={<CourseDetailPage />} />
                <Route
                  path="/courses/:courseId/learn/:lessonId"
                  element={<LessonPlayerPage />}
                />
                <Route path="/youtube-hub" element={<YouTubeHubPage />} />
                <Route path="/labs" element={<LabsPage />} />
                <Route path="/challenges" element={<ChallengesPage />} />
                <Route path="/exams" element={<ExamCentrePage />} />
                <Route path="/exams/:examId/attempt" element={<ExamAttemptPage />} />
                <Route path="/careers" element={<CareersPage />} />
                <Route path="/resources" element={<ResourcesPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/verify" element={<VerifyCertificatePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              {/* Protected Student Workspace */}
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <DashboardLayout mode="student" />
                  </RequireAuth>
                }
              >
                <Route index element={<StudentOverviewPage />} />
                <Route path="courses" element={<StudentCoursesPage />} />
                <Route path="roadmap" element={<StudentRoadmapPage />} />
                <Route path="saved" element={<StudentSavedPage />} />
                <Route path="exams" element={<StudentExamsPage />} />
                <Route path="certificates" element={<StudentCertificatesPage />} />
                <Route path="notifications" element={<StudentNotificationsPage />} />
                <Route path="profile" element={<StudentProfilePage />} />
              </Route>

              {/* Protected Admin Workspace */}
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <DashboardLayout mode="admin" />
                  </RequireAdmin>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="youtube" element={<AdminYouTubePage />} />
                <Route path="announcements" element={<AdminAnnouncementsPage />} />
                <Route path="audit" element={<AdminAuditPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
