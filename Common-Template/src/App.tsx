import type { ReactElement } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { Brand } from './components/Brand';
import { Spinner } from './components/ui/Primitives';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { SheltersPage } from './pages/SheltersPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { TeamsPage } from './pages/TeamsPage';
import { PreparednessPage } from './pages/PreparednessPage';

function SplashScreen() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#06142b] via-[#0b2b60] to-[#0a4f61] px-6 text-center">
      <div className="grid-pattern-light pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 animate-blob rounded-full bg-ocean-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 animate-blob rounded-full bg-aqua-400/25 blur-3xl [animation-delay:2s]" />
      <div className="relative z-10 flex flex-col items-center">
        <Brand variant="light" />
        <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white backdrop-blur">
          <Spinner className="h-5 w-5" />
        </div>
        <p className="mt-4 text-sm font-semibold text-ocean-100/80">Getting your control room ready…</p>
      </div>
    </div>
  );
}

function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <SplashScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function GuestRoute({ children }: { children: ReactElement }) {
  const { user, loading } = useAuth();
  if (loading) return <SplashScreen />;
  if (user) return <Navigate to="/app/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <AuthPage mode="login" />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <AuthPage mode="register" />
                </GuestRoute>
              }
            />
            <Route path="/app" element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/app/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="incidents" element={<IncidentsPage />} />
                <Route path="shelters" element={<SheltersPage />} />
                <Route path="resources" element={<ResourcesPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="preparedness" element={<PreparednessPage />} />
              </Route>
            </Route>
            <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
