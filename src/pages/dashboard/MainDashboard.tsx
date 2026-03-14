import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { auth, db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { TrendingUp, Users, DollarSign, Zap, ArrowUpRight } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MainDashboard() {
  const [userData, setUserData] = useState<any>(null);
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser) return;
      
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
      
      setUserData(userDoc.data());
      setAffiliateData(affDoc.data());
      setLoading(false);
    };
    fetchData();
  }, []);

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
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          Welcome back, {userData?.username}!
        </h1>
        <p className="text-zinc-500">Here's what's happening with your affiliate empire today.</p>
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
                // Use custom toast/modal instead of alert if possible, but for now keeping it simple
              }}
              className="px-4 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
            >
              Copy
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
