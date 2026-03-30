import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { TrendingUp, Users, DollarSign, Zap, ArrowUpRight, Search, FolderOpen, CheckCircle2, User, Copy, Target, BrainCircuit } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { BASE_URL } from '../../constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MainDashboard() {
  console.log('MainDashboard component rendering');
  const [userData, setUserData] = useState<any>(null);
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [referralCount, setReferralCount] = useState(0);
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser?.uid) return;
      
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        setUserData(userDoc.data());

        const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
        setAffiliateData(affDoc.data());
        
        const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
        const referralsSnapshot = await getDocs(referralsQuery);
        setReferralCount(referralsSnapshot.size);
        
        const projectsQuery = query(collection(db, 'users', auth.currentUser.uid, 'contentProjects'), where('uid', '==', auth.currentUser.uid));
        const projectsSnapshot = await getDocs(projectsQuery);
        setProjects(projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err: any) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="animate-pulse space-y-8 p-8">
    <div className="h-64 bg-zinc-100 rounded-3xl" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="h-32 bg-zinc-100 rounded-2xl" />
      <div className="h-32 bg-zinc-100 rounded-2xl" />
      <div className="h-32 bg-zinc-100 rounded-2xl" />
    </div>
  </div>;

  const stats = [
    { name: 'Total Earnings', value: `$${affiliateData?.totalEarningsAud || 0}`, icon: DollarSign, color: 'text-red-600' },
    { name: 'Active Referrals', value: referralCount || affiliateData?.activeReferralsCount || 0, icon: Users, color: 'text-blue-600' },
    { name: 'Commission Rate', value: `${affiliateData?.commissionRate || 70}%`, icon: TrendingUp, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-10 p-8">
      {/* Hero Section with Professional Image */}
      <section className="relative rounded-3xl overflow-hidden h-64 flex items-center p-10 shadow-2xl">
        <img 
          src="https://picsum.photos/seed/affiliate-dashboard/1600/400?blur=2" 
          alt="Professional Dashboard Background" 
          className="absolute inset-0 w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-zinc-900/60" />
        <div className="relative z-10 text-white">
          <h1 className="text-4xl font-bold mb-2">Welcome back, {userData?.username}!</h1>
          <p className="text-zinc-200 text-lg">Your affiliate empire is growing. Let's optimize today.</p>
        </div>
      </section>

      {/* Growth Score & Action Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center">
            <Target className="w-16 h-16 text-red-500 mb-4" />
            <h3 className="text-lg font-bold text-zinc-900 mb-2">Growth Score</h3>
            <div className="text-6xl font-black text-zinc-900 mb-2">84</div>
            <p className="text-sm text-zinc-500">Your site is performing in the top 15% of your niche.</p>
        </div>

        {/* AI Action Plan */}
        <div className="lg:col-span-2 p-8 rounded-3xl bg-zinc-900 text-white shadow-xl flex gap-8">
            <div className="flex-1">
                <div className="flex items-center gap-3 mb-6">
                    <BrainCircuit className="w-8 h-8 text-red-500" />
                    <h3 className="text-2xl font-bold">AI Action Plan</h3>
                </div>
                <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />
                        <p>Update your landing page headline to "Unlock Your Affiliate Potential" for higher conversions.</p>
                    </li>
                    <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />
                        <p>Generate 3 new blog posts based on trending keywords in your niche.</p>
                    </li>
                </ul>
            </div>
            <img 
                src="https://picsum.photos/seed/ai-growth/400/300" 
                alt="AI Growth" 
                className="w-48 h-48 rounded-2xl object-cover hidden md:block"
                referrerPolicy="no-referrer"
            />
        </div>
      </div>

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
    </div>
  );
}
