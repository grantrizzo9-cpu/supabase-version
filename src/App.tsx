import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';

// Public Pages
import Home from './pages/Home';
import Auth from './pages/Auth';

// Dashboard Pages
import DashboardLayout from './components/DashboardLayout';
import MainDashboard from './pages/dashboard/MainDashboard';
import AiStudio from './pages/dashboard/AiStudio';
import DomainManagement from './pages/dashboard/DomainManagement';
import MarketingGuides from './pages/dashboard/MarketingGuides';
import Referrals from './pages/dashboard/Referrals';
import Settings from './pages/dashboard/Settings';
import Leads from './pages/dashboard/tools/Leads';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    console.log('App: Loading...');
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  console.log('App: Rendering, user:', user);
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<ErrorBoundary key="home"><Home /></ErrorBoundary>} />
        <Route path="/auth" element={<ErrorBoundary key="auth">{user ? <Navigate to="/dashboard" replace /> : <Auth />}</ErrorBoundary>} />
        <Route
          path="/dashboard/*"
          element={user ? <DashboardLayout user={user} isAdmin={false} /> : <Navigate to="/auth" replace />}
        >
          <Route path="getting-started" element={<ErrorBoundary key="getting-started"><MainDashboard /></ErrorBoundary>} />
          <Route index element={<ErrorBoundary key="index"><MainDashboard /></ErrorBoundary>} />
          <Route path="ai-studio/*" element={<ErrorBoundary key="ai-studio"><AiStudio /></ErrorBoundary>} />
          <Route path="ai-models" element={<ErrorBoundary key="ai-models"><MainDashboard /></ErrorBoundary>} />
          <Route path="my-websites" element={<ErrorBoundary key="my-websites"><MainDashboard /></ErrorBoundary>} />
          <Route path="leads" element={<ErrorBoundary key="leads"><Leads /></ErrorBoundary>} />
          <Route path="domains" element={<ErrorBoundary key="domains"><DomainManagement user={user!} /></ErrorBoundary>} />
          <Route path="guides" element={<ErrorBoundary key="guides"><MarketingGuides /></ErrorBoundary>} />
          <Route path="referrals" element={<ErrorBoundary key="referrals"><Referrals /></ErrorBoundary>} />
          <Route path="settings" element={<ErrorBoundary key="settings"><Settings /></ErrorBoundary>} />
          <Route path="admin871" element={<ErrorBoundary key="admin871"><MainDashboard /></ErrorBoundary>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
