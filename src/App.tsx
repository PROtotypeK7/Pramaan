import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider, ConnectionProvider, useAuth } from './state/appState';
import { LoginPage } from './features/auth/LoginPage';
import { HomePage } from './features/home/HomePage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { CasesPage } from './features/cases/CasesPage';
import { CaseDetailPage } from './features/cases/CaseDetailPage';
import { NewScreeningPage } from './features/screening/NewScreeningPage';
import { ReviewPage } from './features/review/ReviewPage';
import { EvidencePage } from './features/evidence/EvidencePage';
import { ReportsListPage } from './features/reports/ReportsListPage';
import { ReportDetailPage } from './features/reports/ReportDetailPage';
import { AuditLogPage } from './features/audit/AuditLogPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { NotFoundPage } from './features/misc/NotFoundPage';

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<HomePage />} />
      <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
      <Route path="/cases/new" element={<RequireAuth><NewScreeningPage /></RequireAuth>} />
      <Route path="/cases/:caseId" element={<RequireAuth><CaseDetailPage /></RequireAuth>} />
      <Route path="/cases" element={<RequireAuth><CasesPage /></RequireAuth>} />
      <Route path="/review/:caseId" element={<RequireAuth><ReviewPage /></RequireAuth>} />
      <Route path="/evidence/:caseId" element={<RequireAuth><EvidencePage /></RequireAuth>} />
      <Route path="/reports/:caseId" element={<RequireAuth><ReportDetailPage /></RequireAuth>} />
      <Route path="/reports" element={<RequireAuth><ReportsListPage /></RequireAuth>} />
      <Route path="/audit" element={<RequireAuth><AuditLogPage /></RequireAuth>} />
      <Route path="/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
      <Route path="*" element={<RequireAuth><NotFoundPage /></RequireAuth>} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ConnectionProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ConnectionProvider>
    </AuthProvider>
  );
}
