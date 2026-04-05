import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { StudentRoute, AdminRoute } from './components/auth/ProtectedRoute';

// Lazy-loaded pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const StudentLoginPage = lazy(() => import('./pages/auth/StudentLoginPage'));
const AdminLoginPage = lazy(() => import('./pages/auth/AdminLoginPage'));
const Dashboard = lazy(() => import('./pages/student/Dashboard'));
const PracticeSetupPage = lazy(() => import('./pages/practice/PracticeSetupPage'));
const ActivePracticePage = lazy(() => import('./pages/practice/ActivePracticePage'));
const SessionResultPage = lazy(() => import('./pages/practice/SessionResultPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

/** Loading spinner for lazy routes */
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-1">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 text-sm">Loading...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<StudentLoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Student */}
        <Route path="/dashboard" element={<StudentRoute><Dashboard /></StudentRoute>} />
        <Route path="/practice" element={<StudentRoute><PracticeSetupPage /></StudentRoute>} />
        <Route path="/practice/active" element={<StudentRoute><ActivePracticePage /></StudentRoute>} />
        <Route path="/practice/result" element={<StudentRoute><SessionResultPage /></StudentRoute>} />
        <Route path="/analytics" element={<StudentRoute><AnalyticsPage /></StudentRoute>} />
        <Route path="/leaderboard" element={<StudentRoute><LeaderboardPage /></StudentRoute>} />
        <Route path="/history" element={<StudentRoute><HistoryPage /></StudentRoute>} />

        {/* Admin */}
        <Route path="/admin/*" element={<AdminRoute><AdminPanel /></AdminRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
