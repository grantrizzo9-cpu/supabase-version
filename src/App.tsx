import AuthActionHandler from './pages/AuthActionHandler';
import ResetPassword from './pages/ResetPassword';
import { BrowserRouter as Router, Routes, Route, Navigate, useSearchParams, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { HelmetProvider } from 'react-helmet-async';
// Git sync nudge
import { onAuthStateChanged, User } from 'firebase/auth';
import { ADMIN_EMAILS } from './constants';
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
import OnboardingGuide from './pages/OnboardingGuide';

// Dashboard Pages
import DashboardLayout from './components/DashboardLayout';
import MainDashboard from './pages/dashboard/MainDashboard';
import AIContent from './pages/dashboard/AiContent';
import MyWebsites from './pages/dashboard/MyWebsites';
import DomainManagement from './pages/dashboard/DomainManagement';
import ScheduledPayments from './pages/dashboard/ScheduledPayments';
import MarketingGuides from './pages/dashboard/MarketingGuides';
import AffiliateGuide from './pages/dashboard/AffiliateGuide';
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
import Plans from './pages/dashboard/Plans';
import StandaloneVideoGenerator from './pages/dashboard/tools/StandaloneVideoGenerator';
import SecurityGuide from './pages/dashboard/SecurityGuide';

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

function ProtectedRoute({ user, children }: { user: User | null, children: React.ReactNode }) {
  const location = useLocation();
  console.log('ProtectedRoute: Checking auth', { hasUser: !!user, path: location.pathname });
  if (!user) {
    console.log('ProtectedRoute: No user, redirecting to auth');
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('App.tsx: Mounted, current path:', window.location.pathname);
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      console.log('App.tsx: onAuthStateChanged triggered', { uid: currentUser?.uid, email: currentUser?.email });
      try {
        if (currentUser) {
          console.log('App.tsx: User logged in, updating state');
          setUser(currentUser);
          const adminStatus = currentUser.email ? ADMIN_EMAILS.includes(currentUser.email) : false;
          setIsAdmin(adminStatus);
          console.log('App.tsx: User doc fetched', { isAdmin: adminStatus });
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

    // Safety timeout: if auth state doesn't resolve in 3 seconds, stop loading
    const timeoutId = setTimeout(() => {
      setLoading(prev => {
        if (prev) {
          console.warn('App.tsx: Auth state resolution timed out. Forcing loading to false.');
          return false;
        }
        return prev;
      });
    }, 3000);

    return () => {
      unsubscribe();
      clearTimeout(timeoutId);
    };
  }, []);

  const isPaymentSuccess = window.location.search.includes('payment=success');

  // If we are loading, show a clean spinner
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white text-zinc-900">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
          {isPaymentSuccess && <p className="text-sm font-bold animate-pulse">Finalizing your upgrade...</p>}
        </div>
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
                <Route path="/payment" element={<ProtectedRoute user={user}><Payment /></ProtectedRoute>} />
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
                <Route path="/auth-action-handler" element={<AuthActionHandler />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/crypto-guide" element={<CryptoGuide />} />
                <Route path="/onboarding" element={<ProtectedRoute user={user}><OnboardingGuide /></ProtectedRoute>} />
                <Route path="/preview/:userId/:websiteId" element={<WebsitePreviewPage />} />
                <Route path="/site/:userId/:siteId" element={<PublicWebsite />} />
                <Route path="/signup" element={<Navigate to="/auth?mode=signup" />} />
                <Route path="/signup/:userId/:siteId" element={<WebsiteSignup />} />

                {/* Protected Dashboard Routes */}
                <Route
                  path="/dashboard"
                  element={<ProtectedRoute user={user}><DashboardLayout user={user} isAdmin={isAdmin} /></ProtectedRoute>}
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
                  <Route path="scheduled-payments" element={<ScheduledPayments />} />
                  <Route path="domains" element={<DomainManagement user={user} />} />
                  <Route path="affiliate-guide" element={<AffiliateGuide />} />
                  <Route path="guides" element={<MarketingGuides />} />
                  <Route path="referrals" element={<Referrals />} />
                  <Route path="ai-models" element={<AIModels />} />
                  <Route path="leads" element={<Leads />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="plans" element={<Plans />} />
                  <Route path="api-keys" element={<APIKeys user={user} />} />
                  <Route path="video-generator" element={<StandaloneVideoGenerator />} />
                  <Route path="download" element={<AppDownload />} />
                  <Route path="registrar" element={<RegistrarSettings user={user} isAdmin={isAdmin} />} />
                  <Route path="security-guide" element={<SecurityGuide />} />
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
