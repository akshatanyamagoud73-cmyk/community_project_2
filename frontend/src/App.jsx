import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import SiteLayout from './components/SiteLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ReportPage from './pages/ReportPage';
import TrackPage from './pages/TrackPage';
import MapPage from './pages/MapPage';
import AdminPage from './pages/AdminPage';

function DashboardEntry() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Navigate to="/admin" replace /> : <DashboardPage />;
}

function AppRoutes() {
  return <BrowserRouter><Routes><Route element={<SiteLayout />}>
    <Route index element={<HomePage />} />
    <Route path="login" element={<LoginPage />} />
    <Route path="register" element={<RegisterPage />} />
    <Route path="map" element={<MapPage />} />
    <Route element={<ProtectedRoute />}>
      <Route path="dashboard" element={<DashboardEntry />} />
      <Route path="report" element={<ReportPage />} />
      <Route path="track" element={<TrackPage />} />
      <Route element={<ProtectedRoute adminOnly />}><Route path="admin" element={<AdminPage />} /></Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes></BrowserRouter>;
}

export default function App() {
  return <ThemeProvider><AuthProvider><AppRoutes /></AuthProvider></ThemeProvider>;
}
