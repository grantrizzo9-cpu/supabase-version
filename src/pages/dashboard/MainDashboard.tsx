import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { motion } from 'motion/react';
import { TrendingUp, Users, DollarSign, Zap, ArrowUpRight, Search, FolderOpen } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MainDashboard() {
  const [userData, setUserData] = useState<any>(null);
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser) return;
      
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
        
        const projectsQuery = query(collection(db, 'contentProjects'), where('uid', '==', auth.currentUser.uid));
        const projectsSnapshot = await getDocs(projectsQuery);
        
        setUserData(userDoc.data());
        setAffiliateData(affDoc.data());
        setProjects(projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err: any) {
        if (err.code === 'permission-denied') {
          handleFirestoreError(err, OperationType.GET, 'dashboard-data');
        }
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProjects = projects.filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  if (loading) return <div className="animate-pulse space-y-8">
    <div className="h-32 bg-zinc-100 rounded-3xl" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="h-24 bg-zinc-100 rounded-2xl" />
      <div className="h-24 bg-zinc-100 rounded-2xl" />
      <div className="h-24 bg-zinc-100 rounded-2xl" />
    </div>
  </div>;

  const stats = [
    { name: 'Total Earnings', value: `$${affiliateData?.totalEarningsAud || 0}`, icon: DollarSign, color: 'text-red-600' },
    { name: 'Active Referrals', value: affiliateData?.activeReferralsCount || 0, icon: Users, color: 'text-blue-600' },
    { name: 'Commission Rate', value: `${affiliateData?.commissionRate || 70}%`, icon: TrendingUp, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-10">
      {/* Welcome Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            Welcome back, {userData?.username}!
          </h1>
          <p className="text-zinc-500">Here's what's happening with your affiliate empire today.</p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80 z-20" ref={searchRef}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search your projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              className="w-full bg-white border border-zinc-200 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-all text-zinc-900 shadow-sm"
            />
          </div>
          
          {isSearchFocused && searchQuery && (
            <div className="absolute top-full mt-2 w-full bg-white border border-zinc-100 rounded-xl shadow-xl overflow-hidden max-h-64 overflow-y-auto">
              {filteredProjects.length > 0 ? (
                <div className="py-2">
                  {filteredProjects.map(project => (
                    <button
                      key={project.id}
                      onClick={() => navigate(`/dashboard/ai-studio/project/${project.id}`)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 transition-colors text-left"
                    >
                      <FolderOpen className="w-5 h-5 text-zinc-400" />
                      <span className="font-medium text-zinc-900 truncate">{project.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-sm text-zinc-500">
                  No projects found matching "{searchQuery}"
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.name}
              whileHover={{ y: -4 }}
              className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={cn("p-3 rounded-2xl bg-zinc-50", stat.color)}>
                  <Icon className="w-6 h-6" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-zinc-400" />
              </div>
              <div className="text-2xl font-bold mb-1 text-zinc-900">{stat.value}</div>
              <div className="text-sm text-zinc-500">{stat.name}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions / Plan Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-8 rounded-3xl bg-gradient-to-br from-red-500/10 to-blue-500/5 border border-red-500/10">
          <div className="flex items-center gap-3 mb-6">
            <Zap className="w-6 h-6 text-red-600" />
            <h3 className="text-xl font-bold text-zinc-900">Your Current Plan: {userData?.plan}</h3>
          </div>
          <p className="text-zinc-500 mb-8 leading-relaxed">
            {userData?.isPaid 
              ? "You're currently on a premium plan. You have full access to all AI tools and hosting features."
              : "You're on the Free plan. Upgrade to unlock the full power of Rizzo AI and start earning higher commissions."}
          </p>
          {!userData?.isPaid && (
            <Link to="/pricing" className="inline-flex items-center px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all">
              Upgrade Now
            </Link>
          )}
        </div>

        <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <h3 className="text-xl font-bold mb-6 text-zinc-900">Your Affiliate Link</h3>
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 text-sm font-mono text-zinc-500 truncate">
              {window.location.origin}/auth?ref={userData?.username}
            </div>
            <button 
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/auth?ref=${userData?.username}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="px-4 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all w-24 flex justify-center"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="mt-6 text-xs text-zinc-500">
            Share this link to earn up to 75% commission on every referral.
          </p>
        </div>
      </div>
    </div>
  );
}
