import { Settings, Zap, LogOut, Home, CreditCard, Lock, Star, Clock } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { User } from 'firebase/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  navItems: any[];
  user: User;
  userPlan: string | null;
  isAdmin: boolean;
  handleLogout: () => void;
}

export default function Sidebar({ navItems, user, userPlan, isAdmin, handleLogout }: SidebarProps) {
  const location = useLocation();

  return (
    <aside className="hidden md:flex flex-col w-64 bg-[#0d0d0d] text-white border-r border-white/10 h-screen">
      <div className="p-6 mb-4">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="bg-indigo-600 p-1.5 rounded-lg">
            <Zap size={20} className="fill-white text-white" />
          </div>
          <span className="text-xl font-bold tracking-tighter">RIZZOS<span className="text-indigo-500">AI</span></span>
        </Link>
      </div>
      
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar">
        <Link
          to="/"
          className="flex items-center px-4 py-2.5 text-sm font-medium rounded-lg text-zinc-500 hover:text-white hover:bg-white/5 transition-all mb-6"
        >
          <Home className="w-4 h-4 mr-3" />
          Exit to Home
        </Link>
        
        <div className="px-4 mb-2">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Workspace</span>
        </div>

        {navItems.map((item: any) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
          
          if (item.locked) {
            return (
              <div
                key={item.path + item.name}
                className="flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg text-zinc-600 cursor-not-allowed group relative"
              >
                <div className="flex items-center">
                  <Icon className="w-4 h-4 mr-3 opacity-40" />
                  {item.name}
                </div>
                <Lock className="w-3.5 h-3.5 opacity-40" />
              </div>
            );
          }

          return (
            <Link
              key={item.path + item.name}
              to={item.path}
              className={cn(
                "flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all",
                isActive 
                  ? "bg-white/10 text-white" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className={cn("w-4 h-4 mr-3", isActive ? "text-white" : (item.color || "text-zinc-500"))} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="px-4 py-3 bg-white/5 rounded-xl border border-white/5 mb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
              {user.email?.[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user.email}</p>
              <div className="mt-1">
                <span className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border",
                  userPlan === 'Free' 
                    ? "bg-zinc-800 text-zinc-500 border-zinc-700" 
                    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                )}>
                  {userPlan || 'Free'} Plan
                </span>
              </div>
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center w-full px-4 py-2.5 text-sm font-medium text-zinc-500 rounded-lg hover:text-white hover:bg-white/5 transition-all"
        >
          <LogOut className="w-4 h-4 mr-3" />
          Logout
        </button>
      </div>
      
      {userPlan !== 'Franchise' && (
        <div className="p-4 bg-gradient-to-br from-blue-600 to-indigo-700 m-4 rounded-2xl shadow-lg border border-blue-500/30">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-4 h-4 text-white fill-white" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Franchise Level</span>
          </div>
          <p className="text-[10px] text-blue-100 leading-tight mb-3">
            Unlock 90% commissions and full agency tools.
          </p>
          <Link 
            to="/dashboard/plans"
            className="block w-full py-2 bg-white text-blue-700 text-center text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-blue-50 transition-all shadow-sm"
          >
            Upgrade Now
          </Link>
        </div>
      )}
    </aside>
  );
}
