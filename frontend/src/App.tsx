import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { NewAudit } from './pages/NewAudit';
import { LiveProgress } from './pages/LiveProgress';
import { ReportViewer } from './pages/ReportViewer';
import { SearchEngineDashboard } from './pages/SearchEngineDashboard';
import { OffPageDashboard } from './pages/OffPageDashboard';
import { ImprovementCenter } from './pages/ImprovementCenter';
import { AuditHistory } from './pages/AuditHistory';
import { Integrations } from './pages/Integrations';
import { Settings } from './pages/Settings';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="audits/new" element={<NewAudit />} />
            <Route path="audits/:id/progress" element={<LiveProgress />} />
            <Route path="audits/:id/report" element={<ReportViewer />} />
            <Route path="search/:engine" element={<SearchEngineDashboard />} />
            <Route path="search/comparison" element={<SearchEngineDashboard />} />
            <Route path="off-page" element={<OffPageDashboard />} />
            <Route path="improvement-center" element={<ImprovementCenter />} />
            <Route path="history" element={<AuditHistory />} />
            <Route path="integrations" element={<Integrations />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};
