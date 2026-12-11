import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/routing/ProtectedRoute';
import AdminRoute from './components/routing/AdminRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import AdminPage from './pages/AdminPage';
import ConfigurationsPage from './pages/ConfigurationsPage';
import DashboardPage from './pages/DashboardPage';
import DeploymentDetailsPage from './pages/DeploymentDetailsPage';
import DeploymentHistoryPage from './pages/DeploymentHistoryPage';
import DeploymentSimulatorPage from './pages/DeploymentSimulatorPage';
import HealthMonitoringPage from './pages/HealthMonitoringPage';
import IncidentsPage from './pages/IncidentsPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import ProjectsPage from './pages/ProjectsPage';
import RegisterPage from './pages/RegisterPage';
import RiskAnalyzerPage from './pages/RiskAnalyzerPage';
import RiskDetailsPage from './pages/RiskDetailsPage';
import RollbackPage from './pages/RollbackPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:id" element={<ProjectDetailsPage />} />
                <Route path="/configurations" element={<ConfigurationsPage />} />
                <Route path="/risk-analyzer" element={<RiskAnalyzerPage />} />
                <Route path="/risk-analyzer/:id" element={<RiskDetailsPage />} />
                <Route path="/simulator" element={<DeploymentSimulatorPage />} />
                <Route path="/deployments" element={<DeploymentHistoryPage />} />
                <Route path="/deployments/:id" element={<DeploymentDetailsPage />} />
                <Route path="/rollbacks" element={<RollbackPage />} />
                <Route path="/health" element={<HealthMonitoringPage />} />
                <Route path="/incidents" element={<IncidentsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route element={<AdminRoute />}>
                  <Route path="/admin" element={<AdminPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
