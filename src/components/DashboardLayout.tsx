import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { auth, db } from '../firebase';
import { signOut, User } from 'firebase/auth';
import { doc, getDoc, getDocFromServer, setDoc } from 'firebase/firestore';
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
  HelpCircle
} from 'lucide-react';
import OnboardingModal from './OnboardingModal';
import ToolGuideModal from './ToolGuideModal';
import ErrorBoundary from './ErrorBoundary';
import BackButton from './BackButton';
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
  console.log('DashboardLayout: Rendering', { userUid: user?.uid });
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [userPlan, setUserPlan] = useState<string | null>(null);

  useEffect(() => {
    console.log('DashboardLayout.tsx: useEffect running', { userUid: user?.uid });
    const checkOnboarding = async () => {
      if (user) {
        try {
          console.log('DashboardLayout.tsx: Checking onboarding for', user.uid);
          const userDoc = await getDocFromServer(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            console.log('DashboardLayout.tsx: User data', data);
            setUserPlan(data.plan || 'Free');
            if (!data.hasCompletedOnboarding) {
              console.log('DashboardLayout.tsx: Onboarding not completed, showing modal');
              setShowOnboarding(true);
            } else {
              console.log('DashboardLayout.tsx: Onboarding already completed');
              setShowOnboarding(false);
            }
            
            // Ensure username is reserved (safety check for older accounts)
            if (data.username) {
              const usernameRef = doc(db, 'usernames', data.username.toLowerCase());
              const usernameDoc = await getDoc(usernameRef);
              if (!usernameDoc.exists()) {
                const { setDoc } = await import('firebase/firestore');
                await setDoc(usernameRef, { uid: user.uid });
              }
            }
          }
        } catch (error: any) {
          console.error('Error fetching user data in DashboardLayout:', error);
          if (error.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          }
        }
      }
    };
    checkOnboarding();
  }, [user]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  const isFree = userPlan === 'Free' && !isAdmin;

  const navItems = [
    { name: 'Getting Started', path: '/dashboard/getting-started', icon: Rocket, color: 'text-red-500' },
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, color: 'text-zinc-500' },
    { name: 'Rizzos AI Content', path: '/dashboard/ai-content', icon: Sparkles, locked: isFree, color: 'text-purple-500' },
    { name: 'AI Models & Tools', path: '/dashboard/ai-models', icon: Sparkles, locked: isFree, color: 'text-blue-400' },
    { name: 'My Websites', path: '/dashboard/my-websites', icon: Globe, locked: isFree, color: 'text-blue-500' },
    { name: 'Captured Leads', path: '/dashboard/leads', icon: Users, locked: isFree, color: 'text-yellow-500' },
    { name: 'Domains', path: '/dashboard/domains', icon: Globe, locked: isFree, color: 'text-green-500' },
    { name: 'AI Video Generator', path: '/dashboard/video-generator', icon: Video, color: 'text-red-600' },
    { name: 'Download App', path: '/dashboard/download', icon: Smartphone, color: 'text-blue-500' },
    ...(isAdmin ? [{ name: 'Registrar Settings', path: '/dashboard/registrar', icon: Lock, color: 'text-zinc-500' }] : []),
    { name: 'Marketing Guides', path: '/dashboard/guides', icon: BookOpen, color: 'text-zinc-500' },
    { name: 'Referrals', path: '/dashboard/referrals', icon: Users, color: 'text-zinc-500' },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings, color: 'text-zinc-500' },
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
        <div className={cn(
          "min-h-full flex flex-col",
          location.pathname.includes('/ai-content/') ? "p-0" : "p-6 md:p-10 max-w-7xl mx-auto"
        )}>
          {!location.pathname.includes('/ai-content/') && <BackButton />}
          <div className="flex-1">
            <ErrorBoundary key="dashboard-outlet">
              <Outlet context={{ userPlan, isAdmin }} />
            </ErrorBoundary>
          </div>        </div>
      </main>
    </div>
  );
}
