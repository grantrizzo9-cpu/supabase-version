import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';
import ScrollToTop from './components/ScrollToTop';

// Public Pages
import Home from './pages/Home';
import Pricing from './pages/Pricing';
import Blog from './pages/Blog';
import BlogPostDetail from './pages/BlogPostDetail';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Disclaimer from './pages/Disclaimer';
import Affiliates from './pages/Affiliates';
import Auth from './pages/Auth';

// Dashboard Pages
import DashboardLayout from './components/DashboardLayout';
import MainDashboard from './pages/dashboard/MainDashboard';
import AIStudio from './pages/dashboard/AIStudio';
import MyWebsites from './pages/dashboard/MyWebsites';
import DomainManagement from './pages/dashboard/DomainManagement';
import MarketingGuides from './pages/dashboard/MarketingGuides';
import Referrals from './pages/dashboard/Referrals';
import Settings from './pages/dashboard/Settings';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser && !currentUser.emailVerified && currentUser.providerData.some(p => p.providerId === 'password')) {
        setUser(null);
        setIsAdmin(false);
      } else if (currentUser) {
        setUser(currentUser);
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        setIsAdmin(userDoc.data()?.isAdmin || currentUser.email === 'rentapog@gmail.com');
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white text-zinc-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <Router>
      <ScrollToTop />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:id" element={<BlogPostDetail />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/disclaimer" element={<Disclaimer />} />
        <Route path="/affiliates" element={<Affiliates />} />
        <Route path="/auth" element={user ? <Navigate to="/dashboard" /> : <Auth />} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/dashboard"
          element={user ? <DashboardLayout user={user} isAdmin={isAdmin} /> : <Navigate to="/auth" />}
        >
          <Route index element={<MainDashboard />} />
          <Route 
            path="ai-studio/*" 
            element={
              user ? (
                <AIStudio />
              ) : (
                <div className="flex items-center justify-center h-64 bg-white text-zinc-900">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
                </div>
              )
            } 
          />
          <Route path="my-websites" element={<MyWebsites />} />
          <Route path="domains" element={<DomainManagement />} />
          <Route path="guides" element={<MarketingGuides />} />
          <Route path="referrals" element={<Referrals />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={user && isAdmin ? <DashboardLayout user={user} isAdmin={isAdmin} /> : <Navigate to="/" />}
        >
          <Route index element={<AdminDashboard />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}
