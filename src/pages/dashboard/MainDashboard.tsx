import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { TrendingUp, Users, DollarSign, Zap, ArrowUpRight, Search, FolderOpen, CheckCircle2, User, Copy } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { BASE_URL } from '../../constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MainDashboard() {
  const [userData, setUserData] = useState<any>(null);
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [referralCount, setReferralCount] = useState(0);
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [practiceMode, setPracticeMode] = useState(true);
  const [domain, setDomain] = useState('');
  const [purchasingDns, setPurchasingDns] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);

  const handlePurchaseManagedDns = async () => {
    if (!domain) return;
    setPurchasingDns(true);
    try {
      const response = await fetch('/api/managed-dns/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userUid: auth.currentUser?.uid, domain, practiceMode })
      });
      const data = await response.json();
      if (data.success) {
        alert(practiceMode ? 'Practice run successful! Check server logs.' : 'Managed DNS setup complete!');
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      console.error(err);
      alert('Failed to process Managed DNS: ' + err.message);
    } finally {
      setPurchasingDns(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser?.uid) return;
      
      try {
        let userDocData = null;
        try {
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
          userDocData = userDoc.data();
          setUserData(userDocData);
        } catch (err: any) {
          console.error("Error fetching user doc:", err);
          if (err.code === 'permission-denied') {
            handleFirestoreError(err, OperationType.GET, `users/${auth.currentUser.uid}`);
          }
        }

        let affDocData = null;
        try {
          const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
          affDocData = affDoc.data();
          setAffiliateData(affDocData);
        } catch (err: any) {
          console.error("Error fetching affiliate doc:", err);
          if (err.code === 'permission-denied') {
            handleFirestoreError(err, OperationType.GET, `affiliateProfiles/${auth.currentUser.uid}`);
          }
        }
        
        try {
          const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
          const referralsSnapshot = await getDocs(referralsQuery);
          setReferralCount(referralsSnapshot.size);
        } catch (err: any) {
          console.error("Error fetching referrals:", err);
          if (err.code === 'permission-denied') {
            handleFirestoreError(err, OperationType.GET, `affiliateProfiles/${auth.currentUser.uid}/referrals`);
          }
        }
        
        try {
          const projectsQuery = query(collection(db, 'contentProjects'), where('uid', '==', auth.currentUser.uid));
          const projectsSnapshot = await getDocs(projectsQuery);
          setProjects(projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } catch (err: any) {
          console.error("Error fetching projects:", err);
          if (err.code === 'permission-denied') {
            handleFirestoreError(err, OperationType.GET, 'contentProjects');
          }
        }
      } catch (err: any) {
        console.error("General dashboard fetch error:", err);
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
    { name: 'Total Earnings', value: `${affiliateData?.totalEarningsAud || 0}`, icon: DollarSign, color: 'text-red-600' },
    { name: 'Active Referrals', value: referralCount || affiliateData?.activeReferralsCount || 0, icon: Users, color: 'text-blue-600' },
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
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredProjects.length > 0) {
                  navigate(`/dashboard/ai-studio/project/${filteredProjects[0].id}`);
                  setIsSearchFocused(false);
                }
              }}
              className="w-full bg-white border border-zinc-200 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-all text-zinc-900 shadow-sm"
            />
          </div>
          
          {isSearchFocused && searchQuery && (
            <div className="absolute top-full mt-2 w-full bg-white border border-zinc-100 rounded-xl shadow-xl overflow-hidden max-h-64 overflow-y-auto z-50">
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

      {/* Affiliate Link Quick Copy */}
      <div className="p-6 rounded-3xl bg-zinc-900 text-white shadow-xl overflow-hidden relative group">
        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
          <Users className="w-32 h-32" />
        </div>
        <div className="relative z-10">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-red-500" />
            Your Affiliate Link
          </h3>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex-1 w-full bg-white/10 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono truncate">
              {BASE_URL}/{userData?.username}
            </div>
            <button 
              onClick={() => {
                const link = `https://${BASE_URL}/${userData?.username}`;
                console.log('Attempting to copy:', link);
                
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(link)
                    .then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    })
                    .catch(err => {
                      console.error('Clipboard API failed:', err);
                      // Fallback
                      const textArea = document.createElement("textarea");
                      textArea.value = link;
                      document.body.appendChild(textArea);
                      textArea.select();
                      try {
                        document.execCommand('copy');
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      } catch (copyErr) {
                        console.error('Fallback copy failed:', copyErr);
                      }
                      document.body.removeChild(textArea);
                    });
                } else {
                  // Fallback for browsers without clipboard API
                  const textArea = document.createElement("textarea");
                  textArea.value = link;
                  document.body.appendChild(textArea);
                  textArea.select();
                  try {
                    document.execCommand('copy');
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch (copyErr) {
                    console.error('Fallback copy failed:', copyErr);
                  }
                  document.body.removeChild(textArea);
                }
              }}
              className="w-full sm:w-auto px-6 py-3 bg-white text-zinc-900 font-bold rounded-xl hover:bg-zinc-100 transition-all flex items-center justify-center gap-2"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
          <p className="mt-4 text-xs text-zinc-400">
            Share this link with others. When they sign up, you'll earn a 70% commission on their subscriptions.
          </p>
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

      {/* Referrer Info */}
      {userData?.referrer && (
        <div className="p-6 rounded-3xl bg-zinc-50 border border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-white border border-zinc-100">
              <User className="w-6 h-6 text-zinc-400" />
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Referred By</div>
              <div className="text-lg font-bold text-zinc-900">{userData.referrer}</div>
            </div>
          </div>
          <div className="text-sm text-zinc-500 italic">
            You are part of the {userData.referrer} network.
          </div>
        </div>
      )}

      {/* Quick Actions / Plan Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-8 rounded-3xl bg-gradient-to-br from-red-500/10 to-blue-500/5 border border-red-500/10">
          <div className="flex items-center gap-3 mb-6">
            <Zap className="w-6 h-6 text-red-600" />
            <h3 className="text-xl font-bold text-zinc-900">Your Current Plan: {userData?.plan || 'Free'}</h3>
          </div>
          <p className="text-zinc-500 mb-8 leading-relaxed">
            {userData?.plan === 'Diamond' 
              ? "You're on our highest tier. You have the ultimate infrastructure for your affiliate empire."
              : (userData?.plan === 'Pro' || userData?.plan === 'Professional AI Website Builder')
                ? "You're currently on the Pro plan. Upgrade to Diamond to unlock 75% commissions and 1-on-1 strategy sessions."
                : (userData?.plan === 'Starter' || userData?.plan === 'Weekly')
                  ? "You're currently on the " + userData?.plan + " plan. Upgrade to Pro or Diamond to unlock the full power of Rizzosai and start earning higher commissions."
                  : "You're on the " + (userData?.plan || 'Free/Starter') + " plan. Upgrade to Pro or Diamond to unlock the full power of Rizzosai and start earning higher commissions."}
          </p>
          {userData?.plan !== 'Diamond' && (
            <div className="flex gap-4">
              {(userData?.plan === 'Free' || userData?.plan === 'Starter' || userData?.plan === 'Weekly' || userData?.plan === 'Website Builder' || !userData?.plan) && (
                <>
                  <Link 
                    to="/pricing" 
                    className="inline-flex items-center px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
                  >
                    Upgrade to Pro
                  </Link>
                  <Link 
                    to="/pricing" 
                    className="inline-flex items-center px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
                  >
                    Upgrade to Diamond
                  </Link>
                </>
              )}
              {(userData?.plan === 'Pro' || userData?.plan === 'Professional AI Website Builder') && (
                <Link 
                  to="/pricing" 
                  className="inline-flex items-center px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
                >
                  Upgrade to Diamond
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <h3 className="text-xl font-bold mb-6 text-zinc-900">Recommended: AWeber</h3>
          <p className="text-sm text-zinc-500 mb-6">
            While we use SendGrid for transactional emails, AWeber is a fantastic tool for managing your email subscribers and newsletters.
          </p>
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 text-sm font-mono text-zinc-500 truncate">
              {BASE_URL}/go/aweber
            </div>
            <button 
              onClick={() => {
                navigator.clipboard.writeText(`https://${BASE_URL}/go/aweber`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="px-4 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all w-24 flex justify-center"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="mt-6 text-xs text-zinc-500">
            Share this link to recommend AWeber to your users.
          </p>
        </div>
      </div>
      
      {/* Managed DNS Section */}
      {(userData?.plan === 'Pro' || userData?.plan === 'Diamond') ? (
        <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <Zap className="w-6 h-6 text-yellow-600" />
            <h3 className="text-xl font-bold text-zinc-900">Managed DNS Service</h3>
          </div>
          <p className="text-zinc-600 mb-6">
            Don't want to deal with DNS records? Let our AI do it for you! For a one-time fee, we'll automatically configure your domain's DNS records on Namecheap.
          </p>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="practiceMode"
                checked={practiceMode}
                onChange={(e) => setPracticeMode(e.target.checked)}
                className="w-5 h-5 rounded border-zinc-300 text-yellow-600 focus:ring-yellow-500"
              />
              <label htmlFor="practiceMode" className="text-sm font-medium text-zinc-700">
                Enable Practice Mode (No real changes)
              </label>
            </div>
            <input
              type="text"
              placeholder="e.g., yourdomain.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 focus:outline-none focus:border-yellow-500 transition-all text-zinc-900"
            />
            <button 
              onClick={handlePurchaseManagedDns}
              disabled={purchasingDns || !domain}
              className="px-6 py-3 bg-yellow-600 text-white font-bold rounded-xl hover:bg-yellow-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {purchasingDns ? 'Processing...' : `Purchase Managed DNS ($29)${practiceMode ? ' (Practice)' : ''}`}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm opacity-70">
          <div className="flex items-center gap-3 mb-6">
            <Zap className="w-6 h-6 text-yellow-600" />
            <h3 className="text-xl font-bold text-zinc-900">Managed DNS Service (Pro/Diamond Only)</h3>
          </div>
          <p className="text-zinc-600 mb-6">
            Upgrade to Pro or Diamond to unlock Managed DNS Service and let our AI handle your domain's DNS records automatically.
          </p>
          <Link 
            to="/pricing" 
            className="px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all inline-block"
          >
            Upgrade Now
          </Link>
        </div>
      )}

      {/* Instructions Section */}
      <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
        <h3 className="text-xl font-bold mb-6 text-zinc-900">How to set up AWeber for your subscribers</h3>
        <div className="text-zinc-600 space-y-4">
          <p>1. <strong>Sign up for AWeber:</strong> Use the recommended link above to create your account.</p>
          <p>2. <strong>Create a List:</strong> In your AWeber dashboard, create a new list for your subscribers.</p>
          <p>3. <strong>Design a Signup Form:</strong> Create a form in AWeber to capture subscriber emails.</p>
          <p>4. <strong>Embed the Form:</strong> Copy the HTML code provided by AWeber and paste it into your website where you want the signup form to appear.</p>
          <p><em>Note: You can continue using SendGrid for your transactional emails (like password resets or order confirmations) while using AWeber for your marketing newsletters.</em></p>
        </div>
      </div>
    </div>
  );
}
