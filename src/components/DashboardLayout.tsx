import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { auth, db } from '../firebase';
import { signOut, User } from 'firebase/auth';
import { doc, getDoc, getDocFromServer, setDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { 
  LayoutDashboard, 
  Sparkles, 
  Globe, 
  Settings, 
  Users, 
  BookOpen, 
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Home,
  Rocket,
  Lock,
  Key,
  Smartphone,
  Video,
  HelpCircle,
  CreditCard,
  Clock,
  Star
} from 'lucide-react';
import OnboardingModal from './OnboardingModal';
import ToolGuideModal from './ToolGuideModal';
import ErrorBoundary from './ErrorBoundary';
import BackButton from './BackButton';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface DashboardLayoutProps {
  user: User;
  isAdmin: boolean;
}

export default function DashboardLayout({ user, isAdmin }: DashboardLayoutProps) {
  console.log('CONNECTED');
  console.log('DashboardLayout: Rendering', { userUid: user?.uid });
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);

  useEffect(() => {
    if (!user) return;

    console.log('DashboardLayout.tsx: Setting up user snapshot', user.uid);
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        let currentPlan = data.plan || 'Free';

        // Migration logic: Rename Business to Pro in the database so it's not "made up"
        if (currentPlan === 'Business') {
          console.log('DashboardLayout: Migrating Business plan to Pro');
          updateDoc(doc(db, 'users', user.uid), { plan: 'Pro' }).catch(err => console.error('Migration error (users):', err));
          updateDoc(doc(db, 'affiliateProfiles', user.uid), { plan: 'Pro' }).catch(err => console.error('Migration error (affiliate):', err));
          currentPlan = 'Pro';
        }

        setUserPlan(currentPlan);
        console.log('DashboardLayout: User plan set to', currentPlan);
        setLoadingPlan(false);
        
        if (!data.hasCompletedOnboarding) {
          setShowOnboarding(true);
        } else {
          setShowOnboarding(false);
        }

        // Safety check for username reservation
        if (data.username) {
          getDoc(doc(db, 'usernames', data.username.toLowerCase())).then(usernameDoc => {
            if (!usernameDoc.exists()) {
              setDoc(doc(db, 'usernames', data.username.toLowerCase()), { uid: user.uid });
            }
          });
        }
      } else {
        // User document doesn't exist yet, default to Free and stop loading
        console.warn('DashboardLayout: User document does not exist for UID:', user.uid);
        setUserPlan('Free');
        setLoadingPlan(false);
      }
    }, (error) => {
      console.error('Error in DashboardLayout snapshot:', error);
      setLoadingPlan(false);
      if (error.code === 'permission-denied') {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode || verifying) return;

    setVerifying(true);
    setVerifyError('');

    try {
      const response = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, code: verifyCode })
      });

      const data = await response.json();
      if (data.success) {
        setShowVerifyModal(false);
        // Firebase Auth state will update automatically
      } else {
        setVerifyError(data.error || 'Invalid verification code');
      }
    } catch (err) {
      setVerifyError('Failed to verify code. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResendCode = async () => {
    try {
      const response = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, uid: user.uid })
      });
      
      const data = await response.json();
      if (response.ok) {
        alert('Verification code resent! Please check your inbox.');
      } else {
        alert(`Failed to send code: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Failed to resend code:', err);
      alert('Failed to send verification code. Please check your internet connection.');
    }
  };

  const isFree = userPlan === 'Free' && !isAdmin;
  const hasPremiumPackage = (userPlan && (userPlan.startsWith('Franchise') || userPlan.startsWith('Elite'))) || isAdmin;

  const navItems = [
    { name: 'Getting Started', path: '/dashboard/getting-started', icon: Rocket, color: 'text-red-500' },
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, color: 'text-zinc-500' },
    { name: 'Scheduled Payments', path: '/dashboard/scheduled-payments', icon: Clock, color: 'text-orange-500' },
    { name: 'Security Guide', path: '/dashboard/security-guide', icon: ShieldCheck, color: 'text-red-500' },
    { name: 'Rizzos AI Content', path: '/dashboard/ai-content', icon: Sparkles, locked: isFree, color: 'text-purple-500' },
    { name: 'AI Models & Tools', path: '/dashboard/ai-models', icon: Sparkles, locked: isFree, color: 'text-blue-400' },
    { name: 'My Websites', path: '/dashboard/my-websites', icon: Globe, locked: isFree, color: 'text-blue-500' },
    { name: isAdmin ? 'Captured Leads' : 'Referred Leads', path: '/dashboard/leads', icon: Users, locked: isFree, color: 'text-yellow-500' },
    { name: 'Domains', path: '/dashboard/domains', icon: Globe, locked: isFree, color: 'text-green-500' },
    { name: 'Affiliate Guide', path: '/dashboard/affiliate-guide', icon: Star, locked: !hasPremiumPackage, color: 'text-amber-500' },
    { name: 'AI Video Generator', path: '/dashboard/video-generator', icon: Video, locked: isFree, color: 'text-red-600' },
    { name: 'Download App', path: '/dashboard/download', icon: Smartphone, locked: isFree, color: 'text-blue-500' },
    { name: 'Custom Registrar Keys', path: '/dashboard/registrar', icon: Key, locked: isFree, color: 'text-zinc-500' },
    { name: 'Marketing Guides', path: '/dashboard/guides', icon: BookOpen, locked: isFree, color: 'text-zinc-500' },
    { name: 'Referrals', path: '/dashboard/referrals', icon: Users, locked: isFree, color: 'text-zinc-500' },
    { name: 'Upgrade Plan', path: '/dashboard/plans', icon: CreditCard, color: 'text-emerald-500' },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings, locked: isFree, color: 'text-zinc-500' },
  ];

  if (isAdmin) {
    navItems.push({ name: 'Admin Panel', path: '/dashboard/admin871', icon: ShieldCheck, color: 'text-red-600' });
  }

  return (
    <div className="flex h-screen bg-white text-zinc-900 overflow-hidden font-sans">
      {showOnboarding && <OnboardingModal onComplete={() => setShowOnboarding(false)} />}
      
      {/* Sidebar for Desktop */}
      <Sidebar 
        navItems={navItems} 
        user={user} 
        userPlan={userPlan} 
        isAdmin={isAdmin} 
        handleLogout={handleLogout} 
      />

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b border-zinc-200 flex items-center justify-between px-6 z-50">
        <Link to="/" className="text-lg font-bold tracking-tighter text-zinc-900">
          RIZZOS<span className="text-red-600">AI</span>
        </Link>
        <div className="flex items-center gap-4">
          <button onClick={() => setShowHelp(true)} className="text-zinc-600">
            <HelpCircle className="w-5 h-5" />
          </button>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-zinc-600">
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {showHelp && (
        <ToolGuideModal 
          toolId={location.pathname.split('/')[2] as any || 'ai-content'} 
          onClose={() => setShowHelp(false)} 
        />
      )}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-white z-40 pt-20 px-6 overflow-y-auto">
          <div className="mb-8 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center text-white font-bold">
                {user.email?.[0].toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-900">{user.email}</p>
                <span className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border mt-1",
                  userPlan === 'Free' 
                    ? "bg-zinc-200 text-zinc-500 border-zinc-300" 
                    : "bg-emerald-100 text-emerald-600 border-emerald-200"
                )}>
                  {userPlan || 'Free'} Plan
                </span>
              </div>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map((item: any) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              if (item.locked) {
                return (
                  <div
                    key={item.path + item.name}
                    className="flex items-center justify-between px-4 py-4 text-base font-medium text-zinc-400 rounded-xl"
                  >
                    <div className="flex items-center">
                      <Icon className="w-5 h-5 mr-4 opacity-40" />
                      {item.name}
                    </div>
                    <Lock className="w-4 h-4 opacity-40" />
                  </div>
                );
              }

              return (
                <Link
                  key={item.path + item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center px-4 py-4 text-base font-medium rounded-xl",
                    isActive 
                      ? "bg-red-50 text-red-600" 
                      : "text-zinc-600"
                  )}
                >
                  <Icon className="w-5 h-5 mr-4" />
                  {item.name}
                </Link>
              );
            })}
            <div className="h-px bg-zinc-200 my-4" />
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-4 text-base font-medium text-zinc-500"
            >
              <LogOut className="w-5 h-5 mr-4" />
              Logout
            </button>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0 bg-white">
        {user && !user.emailVerified && user.email !== 'admin@rizzosai.com' && user.providerData.some(p => p.providerId === 'password') && (
          <div className="bg-amber-500 text-white px-6 py-2 flex items-center justify-center gap-4 sticky top-0 z-40 border-b border-amber-600 shadow-sm">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              <p className="text-xs font-bold">Please verify your email address to secure your account.</p>
            </div>
            <button 
              onClick={() => setShowVerifyModal(true)}
              className="px-3 py-1 bg-white text-amber-600 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-zinc-100 transition-all shadow-sm"
            >
              Verify Now
            </button>
          </div>
        )}

        {/* Verification Modal */}
        {showVerifyModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <div className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm" onClick={() => setShowVerifyModal(false)} />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md bg-white rounded-3xl p-8 relative z-10 shadow-2xl text-center space-y-6"
            >
              <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Verify Your Account</h2>
                <p className="text-zinc-500 text-sm">
                  We've sent a 6-digit verification code to <span className="font-bold text-zinc-900">{user.email}</span>.
                </p>
              </div>

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <input 
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-3xl font-black tracking-[12px] py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:border-amber-500 transition-all"
                />
                {verifyError && <p className="text-xs font-bold text-red-500">{verifyError}</p>}
                <button 
                  type="submit"
                  disabled={verifying || verifyCode.length !== 6}
                  className="w-full py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  {verifying ? <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div> : 'Verify Code'}
                </button>
              </form>

              <div className="pt-4 border-t border-zinc-100">
                <p className="text-xs text-zinc-400">
                  Didn't receive the code? Check your spam folder or{' '}
                  <button 
                    onClick={handleResendCode}
                    className="text-amber-600 font-bold hover:underline"
                  >
                    Resend Code
                  </button>
                </p>
              </div>
            </motion.div>
          </div>
        )}
        {isFree && !location.pathname.includes('/dashboard/plans') && (
          <div className="bg-red-600 text-white px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 z-30 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm">Account Not Activated</p>
                <p className="text-xs text-white/80">Complete your payment to unlock all Rizzos AI infrastructure and tools.</p>
              </div>
            </div>
            <Link 
              to="/dashboard/plans"
              className="px-6 py-2 bg-white text-red-600 font-bold rounded-lg text-sm hover:bg-zinc-100 transition-all shadow-sm"
            >
              Activate Now
            </Link>
          </div>
        )}
        <div className={cn(
          "min-h-full flex flex-col",
          location.pathname.includes('/ai-content/') ? "p-0" : "p-6 md:p-10 max-w-7xl mx-auto"
        )}>
          {!location.pathname.includes('/ai-content/') && <BackButton />}
          <div className="flex-1">
            <ErrorBoundary key="dashboard-outlet">
              <Outlet context={{ userPlan, isAdmin, hasPremiumPackage: userPlan === 'Franchise' || isAdmin }} />
            </ErrorBoundary>
          </div>        </div>
      </main>
    </div>
  );
}
