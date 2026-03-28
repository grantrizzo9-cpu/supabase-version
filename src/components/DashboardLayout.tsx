import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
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
  Lock
} from 'lucide-react';
import OnboardingModal from './OnboardingModal';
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
    { name: 'Getting Started', path: '/dashboard/getting-started', icon: Rocket },
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'AI Content Studio', path: '/dashboard/ai-studio', icon: Sparkles, locked: isFree },
    { name: 'AI Models & Tools', path: '/dashboard/ai-models', icon: Sparkles, locked: isFree },
    { name: 'My Websites', path: '/dashboard/my-websites', icon: Globe, locked: isFree },
    { name: 'Captured Leads', path: '/dashboard/leads', icon: Users, locked: isFree },
    { name: 'Domains', path: '/dashboard/domains', icon: Globe, locked: isFree },
    ...(isAdmin ? [{ name: 'Registrar Settings', path: '/dashboard/registrar', icon: Lock }] : []),
    { name: 'Marketing Guides', path: '/dashboard/guides', icon: BookOpen },
    { name: 'Referrals', path: '/dashboard/referrals', icon: Users },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  if (isAdmin) {
    navItems.push({ name: 'Admin Panel', path: '/dashboard/admin871', icon: ShieldCheck });
  }

  return (
    <div className="flex h-screen bg-white text-zinc-900 overflow-hidden">
      {showOnboarding && <OnboardingModal onComplete={() => setShowOnboarding(false)} />}
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-zinc-50 border-r border-zinc-100">
        <div className="p-6">
          <Link to="/" className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            RIZZOSAI
          </Link>
        </div>
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          <Link
            to="/"
            className="flex items-center px-4 py-3 text-sm font-medium rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors mb-4"
          >
            <Home className="w-5 h-5 mr-3" />
            Back to Home
          </Link>
          <div className="h-px bg-zinc-100 mx-4 mb-4" />
          {navItems.map((item: any) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            
            if (item.locked) {
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between px-4 py-3 text-sm font-medium rounded-xl text-zinc-400 cursor-not-allowed group relative"
                >
                  <div className="flex items-center">
                    <Icon className="w-5 h-5 mr-3 opacity-50" />
                    {item.name}
                  </div>
                  <Lock className="w-4 h-4" />
                  <div className="absolute left-full ml-2 px-2 py-1 bg-zinc-900 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
                    Upgrade to unlock
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors",
                  isActive 
                    ? "bg-red-500/10 text-red-600" 
                    : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
                )}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-zinc-100">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-3 text-sm font-medium text-zinc-500 rounded-xl hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-zinc-100 flex items-center justify-between px-6 z-50">
        <Link to="/" className="text-xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          RIZZOSAI
        </Link>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-zinc-900">
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-white z-40 pt-20 px-6">
          <nav className="space-y-2">
            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center px-4 py-4 text-lg font-medium text-zinc-500 rounded-xl mb-4"
            >
              <Home className="w-6 h-6 mr-4" />
              Back to Home
            </Link>
            <div className="h-px bg-zinc-100 mx-4 mb-4" />
            {navItems.map((item: any) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              if (item.locked) {
                return (
                  <div
                    key={item.name}
                    className="flex items-center justify-between px-4 py-4 text-lg font-medium text-zinc-300 rounded-xl"
                  >
                    <div className="flex items-center">
                      <Icon className="w-6 h-6 mr-4 opacity-50" />
                      {item.name}
                    </div>
                    <Lock className="w-5 h-5" />
                  </div>
                );
              }

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center px-4 py-4 text-lg font-medium rounded-xl",
                    isActive 
                      ? "bg-red-500/10 text-red-600" 
                      : "text-zinc-500"
                  )}
                >
                  <Icon className="w-6 h-6 mr-4" />
                  {item.name}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-4 text-lg font-medium text-zinc-500"
            >
              <LogOut className="w-6 h-6 mr-4" />
              Logout
            </button>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pt-16 md:pt-0">
        <div className="p-6 md:p-10 max-w-7xl mx-auto">
          <BackButton />
          <Outlet context={{ userPlan, isAdmin }} />
        </div>
      </main>
    </div>
  );
}
