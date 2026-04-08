import { BrowserRouter as Router, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { HelmetProvider } from 'react-helmet-async';
// Git sync nudge
import { onAuthStateChanged, User } from 'firebase/auth';
import { ADMIN_EMAIL } from './constants';
import { auth, db } from './firebase';
import { doc, getDoc, getDocFromServer } from 'firebase/firestore';
import ScrollToTop from './components/ScrollToTop';
import ChatBot from './components/ChatBot';
import ErrorBoundary from './components/ErrorBoundary';

// Public Pages
import Home from './pages/Home';
import Pricing from './pages/Pricing';
import Blog from './pages/Blog';
import BlogPostDetail from './pages/BlogPostDetail';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Disclaimer from './pages/Disclaimer';
import Affiliates from './pages/Affiliates';
import Contact from './pages/Contact';
import Auth from './pages/Auth';
import Payment from './pages/Payment';
import WebsitePreviewPage from './pages/WebsitePreviewPage';
import PublicWebsite from './pages/PublicWebsite';
import WebsiteSignup from './pages/WebsiteSignup';
import CryptoGuide from './pages/CryptoGuide';

// Dashboard Pages
import DashboardLayout from './components/DashboardLayout';
import MainDashboard from './pages/dashboard/MainDashboard';
import AIContent from './pages/dashboard/AiContent';
import MyWebsites from './pages/dashboard/MyWebsites';
import DomainManagement from './pages/dashboard/DomainManagement';
import MarketingGuides from './pages/dashboard/MarketingGuides';
import Referrals from './pages/dashboard/Referrals';
import Settings from './pages/dashboard/Settings';
import RegistrarSettings from './pages/dashboard/RegistrarSettings';
import UsernameWebsite from './pages/UsernameWebsite';
import SearchConsole from './pages/dashboard/SearchConsole';
import Leads from './pages/dashboard/tools/Leads';
import GettingStarted from './pages/dashboard/GettingStarted';
import AIModels from './pages/dashboard/AIModels';
import APIKeys from './pages/dashboard/APIKeys';
import AppDownload from './pages/dashboard/AppDownload';
import StandaloneVideoGenerator from './pages/dashboard/tools/StandaloneVideoGenerator';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminGuard from './components/AdminGuard';

function GlobalTracker() {
  const [searchParams] = useSearchParams();
  useEffect(() => {
    try {
      const ref = searchParams.get('ref');
      if (ref) {
        localStorage.setItem('affiliateRef', ref);
      }
    } catch (e) {
      console.warn('LocalStorage access denied:', e);
    }
  }, [searchParams]);
  return null;
}

import CustomDomainRouter from './components/CustomDomainRouter';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Test connection to Firestore
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. The client is offline.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      console.log('App.tsx: onAuthStateChanged triggered', { uid: currentUser?.uid, email: currentUser?.email });
      try {
        if (currentUser && !currentUser.emailVerified && currentUser.providerData.some(p => p.providerId === 'password')) {
          console.log('App.tsx: User not verified, logging out');
          setUser(null);
          setIsAdmin(false);
        } else if (currentUser) {
          if (user?.uid !== currentUser?.uid) {
            console.log('App.tsx: User changed, updating state');
            setUser(currentUser);
            const adminStatus = currentUser.email === ADMIN_EMAIL;
            console.log('App.tsx: User doc fetched', { isAdmin: adminStatus });
            setIsAdmin(adminStatus);
          }
        } else {
          console.log('App.tsx: No user session found');
          setUser(null);
          setIsAdmin(false);
        }
      } catch (error) {
        console.error("Auth state change error:", error);
        setUser(null);
        setIsAdmin(false);
      } finally {
        console.log('App.tsx: Auth state resolution complete');
        setLoading(false);
      }
    });

    // Safety timeout: if auth state doesn't resolve in 5 seconds, stop loading
    const timeoutId = setTimeout(() => {
      setLoading(prev => {
        if (prev) {
          console.warn('App.tsx: Auth state resolution timed out. Forcing loading to false.');
          return false;
        }
        return prev;
      });
    }, 5000);

    return () => {
      unsubscribe();
      clearTimeout(timeoutId);
    };
  }, []);

  // console.log('App.tsx: rendering', { loading, user: user?.uid });
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white text-zinc-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <HelmetProvider>
      <Router>
        <CustomDomainRouter>
          <GlobalTracker />
          <ScrollToTop />
          <ChatBot />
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
                <Route path="/contact" element={<Contact />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/payment" element={user ? <Payment /> : <Navigate to="/auth" />} />
                <Route path="/crypto-guide" element={<CryptoGuide />} />
                <Route path="/preview/:userId/:websiteId" element={<WebsitePreviewPage />} />
                <Route path="/site/:userId/:siteId" element={<PublicWebsite />} />
                <Route path="/signup" element={<Navigate to="/auth?mode=signup" />} />
                <Route path="/signup/:userId/:siteId" element={<WebsiteSignup />} />

                {/* Protected Dashboard Routes */}
                <Route
                  path="/dashboard"
                  element={user ? <DashboardLayout user={user} isAdmin={isAdmin} /> : <Navigate to="/auth" />}
                >
                  <Route index element={<MainDashboard />} />
                  <Route 
                    path="ai-content/*" 
                    element={
                      user ? (
                        <AIContent />
                      ) : (
                        <div className="flex items-center justify-center h-64 bg-white text-zinc-900">
                          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
                        </div>
                      )
                    } 
                  />
                  <Route path="my-websites" element={<MyWebsites />} />
                  <Route path="domains" element={<DomainManagement user={user} />} />
                  <Route path="guides" element={<MarketingGuides />} />
                  <Route path="referrals" element={<Referrals />} />
                  <Route path="ai-models" element={<AIModels />} />
                  <Route path="leads" element={<Leads />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="api-keys" element={<APIKeys user={user} />} />
                  <Route path="video-generator" element={<StandaloneVideoGenerator />} />
                  <Route path="download" element={<AppDownload />} />
                  <Route path="registrar" element={<RegistrarSettings user={user} />} />
                  <Route path="search-console/:userId/:websiteId" element={<SearchConsole />} />
                  <Route path="getting-started" element={<GettingStarted />} />
                  {/* Admin Routes */}
                  <Route path="admin871" element={<AdminGuard><AdminDashboard /></AdminGuard>} />
                </Route>

                <Route path="/:username" element={<UsernameWebsite />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
        </CustomDomainRouter>
      </Router>
    </HelmetProvider>
  );
}
