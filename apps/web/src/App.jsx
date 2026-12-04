import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { AppShell } from './components/AppShell.jsx';
import { ForgotPasswordPage, LandingPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/PublicPages.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ComplaintsPage, NewComplaintPage, ComplaintDetailPage } from './pages/ComplaintPages.jsx';
import { CampusSettingsPage, NotificationsPage, ProfilePage, UsersPage } from './pages/UtilityPages.jsx';

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loader"><span className="loader" />Loading your workspace</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/complaints" element={<Protected><ComplaintsPage /></Protected>} />
      <Route path="/complaints/new" element={<Protected roles={['student']}><NewComplaintPage /></Protected>} />
      <Route path="/complaints/:id" element={<Protected><ComplaintDetailPage /></Protected>} />
      <Route path="/notifications" element={<Protected><NotificationsPage /></Protected>} />
      <Route path="/users" element={<Protected roles={['admin']}><UsersPage /></Protected>} />
      <Route path="/settings" element={<Protected roles={['admin']}><CampusSettingsPage /></Protected>} />
      <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
