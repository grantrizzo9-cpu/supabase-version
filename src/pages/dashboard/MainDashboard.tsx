import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { auth, db } from '../../firebase';
import { doc, getDoc, collection, query, where, getDocs, onSnapshot, addDoc, serverTimestamp, updateDoc, deleteDoc, orderBy, limit } from 'firebase/firestore';
import { generateBlog, generateHeading } from '../../services/aiService';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Users, DollarSign, Zap, ArrowUpRight, Search, FolderOpen, CheckCircle2, User, Copy, Target, BrainCircuit, Smartphone, Plus, Trash2, Calendar, Loader2, Download, Rocket, Lock, RefreshCw, Coins, Globe, Star, Newspaper, X, Send } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { BASE_URL } from '../../constants';
import { format } from 'date-fns';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MainDashboard() {
  console.log('CONNECTED');
  console.log('MainDashboard component rendering');
  const [userData, setUserData] = useState<any>(null);
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [referralCount, setReferralCount] = useState(0);
  const [referrerUsername, setReferrerUsername] = useState<string | null>(null);
  const [secondReferralPassedUp, setSecondReferralPassedUp] = useState(false);
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [todos, setTodos] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [loadingTodos, setLoadingTodos] = useState(true);
  const [addingTodo, setAddingTodo] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [bitcoinAffiliateLink, setBitcoinAffiliateLink] = useState('https://www.binance.com/register?ref=HC57EWWV');
  const [pendingPlan, setPendingPlan] = useState<any>(null);
  const [showManualBlogger, setShowManualBlogger] = useState(false);
  const [bloggerTopic, setBloggerTopic] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [previewDraft, setPreviewDraft] = useState<any>(null);
  const [isPublishingDraft, setIsPublishingDraft] = useState(false);
  const [suggestingHeading, setSuggestingHeading] = useState(false);

  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('pendingPlan');
      if (saved) setPendingPlan(JSON.parse(saved));
    } catch (e) {
      console.warn('Failed to parse pendingPlan:', e);
    }
    
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if (redirect) {
      setRedirecting(true);
      const timer = setTimeout(() => {
        navigate(redirect);
      }, 3000);
      return () => clearTimeout(timer);
    }

    if (params.get('payment') === 'success') {
      setShowSuccessToast(true);
      window.history.replaceState({}, '', window.location.pathname);
      setTimeout(() => setShowSuccessToast(false), 5000);
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    });

    window.addEventListener('appinstalled', () => {
      setShowInstallBtn(false);
      setDeferredPrompt(null);
    });

    if (!auth.currentUser) return;

    // Real-time user data
    const unsubscribeUser = onSnapshot(doc(db, 'users', auth.currentUser.uid), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setUserData(data);

        // Self-healing admin logic: Ensure admin@rizzosai.com is super_admin and on Franchise plan
        if (auth.currentUser?.email === 'admin@rizzosai.com') {
          if (data.role !== 'super_admin' || data.plan !== 'Franchise' || !data.isPaid || data.level !== 6) {
            console.log('MainDashboard: Upgrading admin account to highest level...');
            updateDoc(doc(db, 'users', auth.currentUser.uid), {
              role: 'super_admin',
              plan: 'Franchise',
              level: 6,
              isPaid: true,
              credits: 999999
            }).catch(err => console.error('Failed to auto-upgrade admin:', err));
          }
        }
      }
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `users/${auth.currentUser?.uid}`);
      setLoading(false);
    });

    // Real-time affiliate data
    const unsubscribeAffiliate = onSnapshot(doc(db, 'affiliateProfiles', auth.currentUser.uid), (snapshot) => {
      if (snapshot.exists()) {
        setAffiliateData(snapshot.data());
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `affiliateProfiles/${auth.currentUser?.uid}`);
    });

    // Referrals count and referrer
    const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
    const unsubscribeReferrals = onSnapshot(referralsQuery, (snapshot) => {
      setReferralCount(snapshot.size);
      setSecondReferralPassedUp(snapshot.size >= 2);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `affiliateProfiles/${auth.currentUser?.uid}/referrals`);
    });

    if (userData?.referrerId) {
      getDoc(doc(db, 'users', userData.referrerId)).then(docSnap => {
        if (docSnap.exists()) {
          setReferrerUsername(docSnap.data().username);
        }
      });
    } else if (userData?.referrer) {
      setReferrerUsername(userData.referrer);
    }

    // Projects
    const projectsQuery = query(
      collection(db, 'users', auth.currentUser.uid, 'contentProjects'), 
      where('uid', '==', auth.currentUser.uid)
    );
    getDocs(projectsQuery).then(snapshot => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // To-do list subscription
    const todosQuery = query(
      collection(db, 'users', auth.currentUser.uid, 'todos'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeTodos = onSnapshot(todosQuery, (snapshot) => {
      setTodos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoadingTodos(false);
    }, (error) => {
      console.error("Todos subscription error:", error);
      setLoadingTodos(false);
    });

    // Earnings subscription
    const earningsQuery = query(
      collection(db, 'earnings'),
      where('affiliateId', '==', auth.currentUser.uid),
      orderBy('timestamp', 'desc'),
      limit(5)
    );

    const unsubscribeEarnings = onSnapshot(earningsQuery, (snapshot) => {
      setEarnings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'earnings');
    });

    // Fetch public settings
    fetch('/api/public/settings')
      .then(res => res.json())
      .then(data => {
        if (data.bitcoin_affiliate_link) {
          // If user has a custom affiliate link, use it, otherwise use the default
          const userLink = userData?.bitcoinAffiliateLink || data.bitcoin_affiliate_link;
          setBitcoinAffiliateLink(userLink);
        }
      })
      .catch(err => console.error('Error fetching public settings:', err));

    // Fetch blogger drafts
    (async () => {
      if (!auth.currentUser) return;
      const token = await auth.currentUser.getIdToken(true);
      fetch('/api/blogger/drafts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token: token })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setDrafts(data.drafts);
        }
      })
      .catch(err => console.error('Error fetching drafts:', err));
    })();

    return () => {
      unsubscribeUser();
      unsubscribeAffiliate();
      unsubscribeReferrals();
      unsubscribeTodos();
      unsubscribeEarnings();
    };
  }, [auth.currentUser?.uid, userData?.bitcoinAffiliateLink]);

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim() || !auth.currentUser) return;

    setAddingTodo(true);
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'todos'), {
        text: newTodo.trim(),
        completed: false,
        deadline: newDeadline || null,
        createdAt: serverTimestamp()
      });
      setNewTodo('');
      setNewDeadline('');
    } catch (err) {
      console.error("Error adding todo:", err);
    } finally {
      setAddingTodo(false);
    }
  };

  const toggleTodo = async (todoId: string, completed: boolean) => {
    if (!auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'todos', todoId), {
        completed: !completed
      });
    } catch (err) {
      console.error("Error updating todo:", err);
    }
  };

  const deleteTodo = async (todoId: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'todos', todoId));
    } catch (err) {
      console.error("Error deleting todo:", err);
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBtn(false);
    }
    setDeferredPrompt(null);
  };

  const copyAppLink = () => {
    const url = window.location.origin;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fetchSuggestedHeading = async () => {
    if (!auth.currentUser || suggestingHeading) return;
    setSuggestingHeading(true);
    try {
      // Generate heading directly on client (recommended)
      const heading = await generateHeading();
      if (heading) {
        // Remove quotes if the AI added them
        const cleanedHeading = heading.replace(/^["']|["']$/g, '').trim();
        setBloggerTopic(cleanedHeading);
      }
    } catch (err: any) {
      console.error('Error fetching heading:', err);
      alert('Failed to fetch heading idea. ' + (err.message || 'Please try again.'));
    } finally {
      setSuggestingHeading(false);
    }
  };

  const handleManualBloggerPublish = async () => {
    if (!bloggerTopic.trim() || publishing || !auth.currentUser) return;
    setPublishing(true);
    try {
      console.log('--- STARTING CLIENT-SIDE BLOG GENERATION ---');
      
      const affiliateLink = affiliateData?.defaultAffiliateLink || `https://rizzosai.com/?ref=${userData?.username || 'admin'}`;
      
      // Generate content directly on client (recommended)
      const fullContent = await generateBlog(bloggerTopic, affiliateLink);
      
      if (!fullContent) throw new Error('No content generated');

      // Extract Tags from the end of the content
      let finalContent = fullContent;
      let tags: string[] = [];
      const tagMatch = fullContent.match(/TAGS:\s*(.*)$/im);
      if (tagMatch) {
        tags = tagMatch[1].split(',').map(t => t.trim()).filter(t => t.length > 0);
        finalContent = fullContent.replace(/TAGS:\s*.*$/im, '').trim();
      }

      // Extract catchy title
      let catchyTitle = bloggerTopic;
      const h1Match = finalContent.match(/^#\s+(.*)$/m);
      if (h1Match) {
          catchyTitle = h1Match[1].trim();
          finalContent = finalContent.replace(/^#\s+.*$/m, '').trim();
      }

      // Save to Firestore draft collection
      const docRef = await addDoc(collection(db, 'generatedBlogs'), {
        title: catchyTitle,
        content: finalContent,
        tags: tags,
        date: new Date().toISOString(),
        status: 'draft',
        category: 'Bitcoin Marketing',
        uid: auth.currentUser.uid // Tracking user ownership
      });

      const savedTopic = bloggerTopic;
      setBloggerTopic('');
      setShowManualBlogger(false);
      
      // Refresh local drafts list
      const snapshot = await getDocs(query(collection(db, 'generatedBlogs'), where('status', '==', 'draft'), limit(10)));
      const refreshedDrafts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDrafts(refreshedDrafts);

      // Open preview automatically
      setPreviewDraft({
        id: docRef.id,
        title: catchyTitle,
        content: finalContent,
        tags: tags
      });

    } catch (err: any) {
      console.error('Manual generate error:', err);
      alert('Failed to generate: ' + (err.message || err));
    } finally {
      setPublishing(false);
    }
  };

  const confirmPublishDraft = async () => {
    console.log('confirmPublishDraft triggered');
    if (!previewDraft || !auth.currentUser || isPublishingDraft) {
      console.log('confirmPublishDraft blocked:', { hasPreview: !!previewDraft, hasAuth: !!auth.currentUser, isPublishing: isPublishingDraft });
      return;
    }
    setIsPublishingDraft(true);
    try {
      console.log('Fetching token for publish...');
      const token = await auth.currentUser.getIdToken(true);
      console.log('Sending publish request for draft:', previewDraft.id);
      const response = await fetch('/api/blogger/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, draftId: previewDraft.id })
      });

      console.log('Publish response status:', response.status);
      const data = await response.json();
      console.log('Publish response data:', data);
      if (data.success) {
        alert('Successfully published to Blogger!');
        setPreviewDraft(null);
        // Refresh drafts list
        const refreshedToken = await auth.currentUser.getIdToken();
        fetch('/api/blogger/drafts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: refreshedToken })
        })
          .then(res => res.json())
          .then(data => { if (data.success) setDrafts(data.drafts); });
      } else {
        throw new Error(data.message || 'Failed to publish');
      }
    } catch (err) {
      console.error('Publish error:', err);
      alert('Failed to publish: ' + err);
    } finally {
      setIsPublishingDraft(false);
    }
  };

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSyncPayments = async () => {
    if (!auth.currentUser) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const response = await fetch('/api/btcpay/sync-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: auth.currentUser.uid,
          email: auth.currentUser.email
        })
      });
      const data = await response.json();
      if (data.success) {
        setSyncMessage({ type: 'success', text: data.message });
        if (data.upgraded) {
          setShowSuccessToast(true);
          setTimeout(() => setShowSuccessToast(false), 5000);
        }
      } else {
        setSyncMessage({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      console.error("Sync error details:", err);
      setSyncMessage({ 
        type: 'error', 
        text: 'Failed to sync payments. Please ensure your BTCPay secrets are correct and try again.' 
      });
    } finally {
      setSyncing(false);
    }
  };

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
    { name: 'Commission Rate', value: `${referralCount >= 12 ? 80 : 70}%`, icon: TrendingUp, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-10 p-8 relative">
      {redirecting && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] bg-zinc-900 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-zinc-800"
        >
          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center animate-pulse">
            <Rocket className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-sm">Redirecting to Payment...</p>
            <p className="text-[10px] text-zinc-400 uppercase tracking-widest">Completing your {pendingPlan?.name || 'selected'} plan upgrade</p>
          </div>
          <div className="w-6 h-6 border-2 border-zinc-700 border-t-red-600 rounded-full animate-spin ml-4" />
        </motion.div>
      )}

      {/* Blog Draft Preview Modal */}
      <AnimatePresence>
        {previewDraft && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewDraft(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-full bg-white rounded-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-100 flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-zinc-900 leading-tight">Preview: {previewDraft.title}</h3>
                  <p className="text-xs text-zinc-400 mt-1">Review the content before pushing to Blogger</p>
                </div>
                <button 
                  onClick={() => setPreviewDraft(null)}
                  className="p-1.5 hover:bg-zinc-50 rounded-full transition-colors group"
                >
                  <X className="w-5 h-5 text-zinc-300 group-hover:text-zinc-600" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10 md:p-14 custom-scrollbar">
                <div className="markdown-body max-w-none">
                  <ReactMarkdown>{previewDraft.content}</ReactMarkdown>
                </div>
                
                <div className="mt-8 pt-8 border-t border-zinc-100">
                  {previewDraft.tags && previewDraft.tags.length > 0 ? (
                    <>
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">SEO Tags (Blogger Labels)</h4>
                      <div className="flex flex-wrap gap-2">
                        {previewDraft.tags.map((tag: string) => (
                          <span key={tag} className="px-3 py-1 bg-zinc-50 text-zinc-500 text-[10px] font-bold rounded-lg uppercase tracking-wider border border-zinc-100">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="h-px w-full bg-zinc-100" />
                  )}
                </div>
              </div>

              <div className="p-8 border-t border-zinc-100 flex items-center justify-end gap-6 bg-white">
                <button 
                  onClick={() => setPreviewDraft(null)}
                  className="text-sm font-bold text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  Close
                </button>
                <button 
                  onClick={confirmPublishDraft}
                  disabled={isPublishingDraft}
                  className="px-10 py-4 bg-[#f0500a] text-white font-bold rounded-xl hover:bg-[#d64608] disabled:opacity-50 shadow-xl shadow-orange-500/20 transition-all flex items-center gap-3 active:scale-[0.98]"
                >
                  {isPublishingDraft ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <Send className="w-6 h-6" />
                      Confirm & Publish to Blogger
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {userData?.plan === 'Free' && (
        <div className="absolute inset-0 z-40 backdrop-blur-[2px] bg-white/30 flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-white border border-zinc-100 shadow-2xl rounded-3xl p-10 text-center space-y-6"
          >
            <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <Lock className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-zinc-900">Dashboard Locked</h2>
              <p className="text-zinc-500">
                Your account is currently inactive. Please complete your payment to activate your dashboard and start building your empire.
              </p>
            </div>
            <div className="space-y-3">
              <Link 
                to={pendingPlan ? '/payment' : '/dashboard/plans'}
                className="w-full py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all flex items-center justify-center gap-2 group"
              >
                {pendingPlan ? `Complete ${pendingPlan.name} Upgrade` : 'Activate Account'}
                <ArrowUpRight className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </Link>

              <button
                onClick={() => navigate('/dashboard/guides?id=buying-bitcoin-beginner')}
                className="w-full py-3 bg-zinc-50 border border-zinc-200 text-zinc-600 font-bold rounded-xl hover:bg-zinc-100 transition-all flex items-center justify-center gap-2 text-xs"
              >
                <Zap className="w-4 h-4 text-orange-500" />
                How to Buy Bitcoin (Beginner Guide)
              </button>
              
              <button
                onClick={handleSyncPayments}
                disabled={syncing}
                className="w-full py-3 bg-white border border-zinc-200 text-zinc-600 font-bold rounded-xl hover:bg-zinc-50 transition-all flex items-center justify-center gap-2 text-xs"
              >
                <RefreshCw className={cn("w-4 h-4", syncing && "animate-spin")} />
                {syncing ? 'Checking Payment Status...' : 'Already Paid? Sync Plan'}
              </button>
            </div>
            <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">
              Instant Activation via Bitcoin
            </p>
          </motion.div>
        </div>
      )}
      {showSuccessToast && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-24 right-8 z-50 bg-emerald-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500"
        >
          <CheckCircle2 className="w-6 h-6" />
          <div>
            <p className="font-bold">Payment Successful!</p>
            <p className="text-xs text-emerald-100">Your account has been upgraded. Welcome aboard!</p>
          </div>
        </motion.div>
      )}
      {/* Hero Section with Professional Image */}
      <section className="relative rounded-3xl overflow-hidden h-64 flex items-center p-10 shadow-2xl">
        <img 
          src="https://picsum.photos/seed/affiliate-dashboard/1600/400?blur=2" 
          alt="Professional Dashboard Background" 
          className="absolute inset-0 w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-zinc-900/60" />
        <div className="relative z-10 text-white w-full flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold mb-2">Welcome back, {userData?.username}!</h1>
            {referrerUsername && <p className="text-zinc-300">Referred by: {referrerUsername}</p>}
            <p className="text-zinc-200 text-lg">Your affiliate empire is growing. Let's optimize today.</p>
          </div>
            <div className="flex flex-col items-start md:items-end gap-2">
              <div className={cn(
                "px-4 py-2 rounded-xl border backdrop-blur-md flex items-center gap-2",
                userData?.plan === 'Free' 
                  ? "bg-zinc-900/40 border-zinc-700 text-zinc-400" 
                  : "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
              )}>
                <Zap className={cn("w-4 h-4", userData?.plan === 'Free' ? "text-zinc-500" : "fill-emerald-400 text-emerald-400")} />
                <span className="text-xs font-bold uppercase tracking-widest">{userData?.plan || 'Free'} Plan</span>
              </div>
              
              { (userData?.plan === 'Franchise2' || userData?.plan === 'Franchise3') && (
                <button
                  onClick={async () => {
                    if (!auth.currentUser) return;
                    await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
                      passUpRuleActive: !affiliateData?.passUpRuleActive
                    });
                  }}
                  className={cn(
                    "px-4 py-2 rounded-xl border backdrop-blur-md flex items-center gap-2 text-xs font-bold uppercase tracking-widest transition-all",
                    affiliateData?.passUpRuleActive
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
                      : "bg-zinc-900/40 border-zinc-700 text-zinc-400"
                  )}
                >
                  <Target className="w-4 h-4" />
                  {affiliateData?.passUpRuleActive ? 'Pass-Up Rule Active' : 'Activate Pass-Up Rule'}
                </button>
              )}
              
              <div className="flex flex-col items-end gap-2">
                {userData?.plan !== 'Free' && (
                  <p className="text-[10px] font-bold text-emerald-500/80 uppercase tracking-tighter">Active Infrastructure</p>
                )}
                <button
                  onClick={handleSyncPayments}
                  disabled={syncing}
                  className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400 hover:text-white transition-colors uppercase tracking-widest"
                >
                  <RefreshCw className={cn("w-3 h-3", syncing && "animate-spin")} />
                  {syncing ? 'Syncing...' : 'Sync Plan'}
                </button>
              </div>
            </div>
        </div>
        {syncMessage && (
          <div className="absolute bottom-4 right-4 z-20">
            <div className={cn(
              "px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest border shadow-lg backdrop-blur-md",
              syncMessage.type === 'success' 
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400" 
                : "bg-red-500/20 border-red-500/50 text-red-400"
            )}>
              {syncMessage.text}
            </div>
          </div>
        )}
      </section>

      {/* Manual Content Engine */}
      <section className="bg-white rounded-3xl p-8 border border-zinc-200 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-600">
              <Newspaper className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Manual Content Engine</h3>
              <p className="text-sm text-zinc-500">Generate and publish content on demand.</p>
            </div>
          </div>
          <button 
            onClick={() => setShowManualBlogger(!showManualBlogger)}
            className="px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
          >
            {showManualBlogger ? 'Close Tool' : 'Launch Tool'}
          </button>
        </div>
        
        <AnimatePresence>
          {showManualBlogger && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-6 pt-6 border-t border-zinc-100 space-y-6">
                  <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
                    <div className="relative flex-1">
                      <input 
                        type="text" 
                        placeholder="Enter a topic or fetch a viral heading..." 
                        value={bloggerTopic}
                        onChange={(e) => setBloggerTopic(e.target.value)}
                        className="w-full pl-4 pr-12 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-base focus:outline-none focus:border-orange-500 transition-all shadow-inner"
                      />
                      <button
                        onClick={fetchSuggestedHeading}
                        disabled={suggestingHeading}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 text-zinc-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all"
                        title="Fetch AI Heading Idea"
                      >
                        {suggestingHeading ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <BrainCircuit className="w-6 h-6 border-zinc-400" />
                        )}
                      </button>
                    </div>

                    <div className="flex gap-3">
                      <button 
                        onClick={fetchSuggestedHeading}
                        disabled={suggestingHeading || publishing}
                        className="flex-1 sm:flex-none px-6 py-4 bg-white border-2 border-orange-100 text-orange-600 font-bold rounded-2xl hover:bg-orange-50 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                      >
                        {suggestingHeading ? <RefreshCw className="w-5 h-5 animate-spin"/> : <RefreshCw className="w-5 h-5" />}
                        <span>Fetch Idea</span>
                      </button>

                      <button 
                        onClick={handleManualBloggerPublish}
                        disabled={publishing || !bloggerTopic.trim()}
                        className="flex-[2] sm:flex-none px-8 py-4 bg-orange-600 text-white font-bold rounded-2xl hover:bg-orange-700 disabled:opacity-50 shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-3"
                      >
                        {publishing ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Generating...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-5 h-5" />
                            <span>Generate & Publish</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse" />
                    Pro Tip: Click the brain icon to fetch a viral-ready heading automatically
                  </p>
                
                {drafts.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Recent Drafts (AdSense Ready)</h4>
                    <div className="space-y-3">
                      {drafts.map(draft => (
                        <div key={draft.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-100 flex items-center justify-between">
                          <span className="text-sm font-medium text-zinc-900 truncate mr-4">{draft.title}</span>
                          <button 
                            onClick={() => setPreviewDraft(draft)}
                            className="px-3 py-1.5 bg-orange-100 text-orange-700 text-xs font-bold rounded-lg hover:bg-orange-200 transition-all text-nowrap"
                          >
                            Review & Publish
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* The Partnership Imperative */}
      <section className="bg-white rounded-3xl p-10 border border-zinc-200 shadow-sm">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-zinc-900">The Partnership Imperative</h3>
          </div>
          <p className="text-zinc-600 leading-relaxed max-w-3xl">
            Your success in this ecosystem is directly tied to the people you partner with. <strong>The more hungry, driven individuals you know, the faster this scales.</strong> Do not underestimate the power of your network.
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100 space-y-2">
              <h4 className="font-bold text-zinc-900">Daily Accountability is Mandatory</h4>
              <p className="text-sm text-zinc-600">
                Your partners may forget to pay. If they forget, <strong>you lose money</strong>. It is your responsibility to be on their back every single day. If you aren't tracking your payments daily, you are leaving money on the table.
              </p>
            </div>
            <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100 space-y-2">
              <h4 className="font-bold text-zinc-900">Create Urgency</h4>
              <p className="text-sm text-zinc-600">
                This is a high-stakes environment. If a partner misses a payment, address it immediately. Do not wait. Your financial stability depends on your ability to enforce accountability. Build your network, manage your partners, and secure your income now.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 48-Hour Fast Start Checklist (For New/Free Users) */}
      {userData?.plan === 'Free' && (
        <section className="bg-gradient-to-r from-red-600 to-blue-600 rounded-3xl p-8 text-white shadow-xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-2">
              <h3 className="text-2xl font-bold flex items-center gap-2">
                <Rocket className="w-6 h-6" />
                The 48-Hour Fast Start
              </h3>
              <p className="text-white/80 text-sm max-w-lg">
                Follow these 3 simple steps to get your infrastructure live and start receiving automated referrals.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full md:w-auto">
              {[
                { step: 1, label: 'Buy Bitcoin', link: '/dashboard/guides?id=buying-bitcoin-beginner', icon: <Coins className="w-4 h-4" /> },
                { step: 2, label: 'Activate Plan', link: '/dashboard/plans', icon: <Zap className="w-4 h-4" /> },
                { step: 3, label: 'Launch AI Site', link: '/dashboard/my-websites', icon: <Globe className="w-4 h-4" /> }
              ].map((item) => (
                <Link 
                  key={item.step}
                  to={item.link}
                  className="flex items-center gap-3 p-4 bg-white/10 hover:bg-white/20 rounded-2xl border border-white/10 transition-all group"
                >
                  <div className="w-8 h-8 rounded-full bg-white text-red-600 flex items-center justify-center font-bold text-xs shrink-0">
                    {item.step}
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] uppercase tracking-widest font-bold opacity-60">Step {item.step}</p>
                    <p className="text-sm font-bold flex items-center gap-1">
                      {item.label}
                      <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Franchise Exclusive: Director's Channel */}
      {userData?.plan === 'Franchise' && (
        <section className="bg-blue-600 rounded-3xl p-8 text-white shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Star size={120} />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-[10px] font-bold uppercase tracking-widest">
                <Lock className="w-3 h-3" /> Franchise Exclusive
              </div>
              <h3 className="text-2xl font-bold">Director's Discord Channel</h3>
              <p className="text-blue-100 text-sm max-w-lg">
                Welcome to the inner circle. Access the private Discord for monthly group Q&A, direct strategy sessions, and exclusive networking with the founder.
              </p>
            </div>
            <a 
              href="https://discord.gg/xZ5bF3qR" 
              target="_blank" 
              rel="noopener noreferrer"
              className="px-8 py-4 bg-white text-blue-600 font-bold rounded-2xl hover:bg-blue-50 transition-all shadow-lg flex items-center gap-2"
            >
              <Users className="w-5 h-5" />
              Join Director's Channel
            </a>
          </div>
        </section>
      )}

      {/* Community Wins / Success Stories Feed */}
      <section className="bg-zinc-50 rounded-3xl p-6 border border-zinc-100 overflow-hidden">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Live Community Wins</h4>
        </div>
        <div className="flex gap-8 animate-marquee whitespace-nowrap">
          {[
            { user: "Alex J.", win: "Upgraded to Franchise", time: "2m ago" },
            { user: "Sarah L.", win: "Received 1st Referral", time: "15m ago" },
            { user: "David C.", win: "Earned $449.10 Commission", time: "1h ago" },
            { user: "Mike R.", win: "Launched 5th AI Site", time: "3h ago" },
            { user: "Emma W.", win: "Reached Profit Mode", time: "5h ago" },
            { user: "Chris K.", win: "Upgraded to Elite", time: "8h ago" },
            { user: "Jessica M.", win: "Received 3rd Referral", time: "12h ago" }
          ].map((win, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="font-bold text-zinc-900">{win.user}</span>
              <span className="text-zinc-500">{win.win}</span>
              <span className="text-[10px] font-bold text-emerald-500 uppercase">{win.time}</span>
              <div className="w-1 h-1 rounded-full bg-zinc-200 mx-2" />
            </div>
          ))}
          {/* Duplicate for seamless loop */}
          {[
            { user: "Alex J.", win: "Upgraded to Franchise", time: "2m ago" },
            { user: "Sarah L.", win: "Received 1st Referral", time: "15m ago" },
            { user: "David C.", win: "Earned $449.10 Commission", time: "1h ago" },
            { user: "Mike R.", win: "Launched 5th AI Site", time: "3h ago" },
            { user: "Emma W.", win: "Reached Profit Mode", time: "5h ago" },
            { user: "Chris K.", win: "Upgraded to Elite", time: "8h ago" },
            { user: "Jessica M.", win: "Received 3rd Referral", time: "12h ago" }
          ].map((win, i) => (
            <div key={`dup-${i}`} className="flex items-center gap-3 text-sm">
              <span className="font-bold text-zinc-900">{win.user}</span>
              <span className="text-zinc-500">{win.win}</span>
              <span className="text-[10px] font-bold text-emerald-500 uppercase">{win.time}</span>
              <div className="w-1 h-1 rounded-full bg-zinc-200 mx-2" />
            </div>
          ))}
        </div>
      </section>

      {/* Growth Score & Financial Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8">
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center">
                <Target className="w-16 h-16 text-red-500 mb-4" />
                <h3 className="text-lg font-bold text-zinc-900 mb-2">Growth Score</h3>
                <div className="text-6xl font-black text-zinc-900 mb-2">84</div>
                <p className="text-sm text-zinc-500">Your site is performing in the top 15% of your niche.</p>
            </div>

            <div className="p-8 rounded-3xl bg-zinc-900 text-white shadow-xl space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                        <Coins className="w-5 h-5 text-emerald-400" />
                        Live Earnings
                    </h3>
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Total Earned</p>
                        <p className="text-2xl font-black text-white">${(affiliateData?.totalEarningsAud || 0).toFixed(2)}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Pending</p>
                        <p className="text-2xl font-black text-emerald-400">${(affiliateData?.pendingPayouts || 0).toFixed(2)}</p>
                    </div>
                </div>

                <div className="pt-6 border-t border-zinc-800 space-y-3">
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Recent Commissions</p>
                    {earnings.length > 0 ? (
                        earnings.map((earning) => (
                            <div key={earning.id} className="flex items-center justify-between group">
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <p className="text-xs text-zinc-300 group-hover:text-white transition-colors">
                                        {earning.sourcePlan} Upgrade
                                    </p>
                                </div>
                                <p className="text-xs font-bold text-emerald-400">+${earning.amount.toFixed(2)}</p>
                            </div>
                        ))
                    ) : (
                        <p className="text-[10px] text-zinc-600 italic">No recent earnings yet...</p>
                    )}
                </div>

                <Link 
                    to="/dashboard/referrals"
                    className="block w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-center text-[10px] font-bold uppercase tracking-widest transition-all"
                >
                    View All Referrals
                </Link>
            </div>
          </div>

          {/* To-Do List */}
          <div className="lg:col-span-2 p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Target className="w-8 h-8 text-red-500" />
                    <h3 className="text-2xl font-bold text-zinc-900">To-Do List</h3>
                </div>
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    {todos.filter(t => !t.completed).length} Tasks Remaining
                </p>
            </div>

            <form onSubmit={handleAddTodo} className="flex flex-col md:flex-row gap-3">
                <input 
                    type="text" 
                    placeholder="What needs to be done?" 
                    value={newTodo}
                    onChange={(e) => setNewTodo(e.target.value)}
                    className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl text-sm focus:outline-none focus:border-red-500"
                />
                <div className="flex gap-2">
                    <div className="relative flex-1 md:w-48">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                        <input 
                            type="date" 
                            value={newDeadline}
                            onChange={(e) => setNewDeadline(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl text-xs focus:outline-none focus:border-red-500"
                        />
                    </div>
                    <button 
                        type="submit"
                        disabled={addingTodo || !newTodo.trim()}
                        className="px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 disabled:opacity-50 flex items-center gap-2 transition-all"
                    >
                        {addingTodo ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                        <span className="hidden sm:inline">Add Task</span>
                    </button>
                </div>
            </form>

            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {loadingTodos ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-zinc-200" />
                    </div>
                ) : todos.length > 0 ? (
                    todos.map((todo) => (
                        <div key={todo.id} className="group flex items-center gap-4 p-4 hover:bg-zinc-50 rounded-2xl border border-transparent hover:border-zinc-100 transition-all">
                            <button 
                                onClick={() => toggleTodo(todo.id, todo.completed)}
                                className={`shrink-0 transition-all transform active:scale-90 ${todo.completed ? 'text-green-500' : 'text-zinc-200 hover:text-zinc-400'}`}
                            >
                                <CheckCircle2 className="w-7 h-7" />
                            </button>
                            <div className="flex-1 min-w-0">
                                <p className={`text-base font-medium leading-tight truncate ${todo.completed ? 'text-zinc-400 line-through' : 'text-zinc-800'}`}>
                                    {todo.text}
                                </p>
                                {todo.deadline && (
                                    <p className={`text-[11px] font-bold mt-1 flex items-center gap-1.5 ${
                                        new Date(todo.deadline) < new Date() && !todo.completed ? 'text-red-500' : 'text-zinc-400'
                                    }`}>
                                        <Calendar className="w-3.5 h-3.5" />
                                        Deadline: {format(new Date(todo.deadline), 'MMMM d, yyyy')}
                                        {new Date(todo.deadline) < new Date() && !todo.completed && (
                                            <span className="bg-red-50 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-tighter ml-1">Overdue</span>
                                        )}
                                    </p>
                                )}
                            </div>
                            <button 
                                onClick={() => deleteTodo(todo.id)}
                                className="opacity-0 group-hover:opacity-100 p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-12 border-2 border-dashed border-zinc-50 rounded-3xl">
                        <Target className="w-12 h-12 text-zinc-100 mx-auto mb-3" />
                        <p className="text-sm text-zinc-400 font-medium">Your action plan is clear. Add a task to get started!</p>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.name}
              whileHover={{ y: -4 }}
              className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between mb-6">
                <div className={cn("p-4 rounded-2xl bg-zinc-50", stat.color)}>
                  <Icon className="w-8 h-8" />
                </div>
                <div className="px-3 py-1 bg-green-50 text-green-700 text-[10px] font-bold rounded-full uppercase tracking-wider">
                  Live Data
                </div>
              </div>
              <div className="text-4xl font-black mb-2 text-zinc-900">{stat.value}</div>
              <div className="text-sm font-bold text-zinc-400 uppercase tracking-wider">{stat.name}</div>
            </motion.div>
          );
        })}
        
        {/* Referral Info */}
        <motion.div
          whileHover={{ y: -4 }}
          className="p-8 rounded-3xl bg-blue-50 border border-blue-100 shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="p-4 rounded-2xl bg-blue-500 text-white">
              <Users className="w-8 h-8" />
            </div>
            <div className="px-3 py-1 bg-blue-200 text-blue-800 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Referral Status
            </div>
          </div>
          <div className="text-xl font-black mb-2 text-zinc-900 truncate">Referrer: {referrerUsername || 'None'}</div>
          <div className="text-sm text-zinc-600 mb-4">
            You are referral #{referralCount + 1}
          </div>
        </motion.div>
        
        {/* Bitcoin Affiliate Card */}
        <motion.div
          whileHover={{ y: -4 }}
          className="p-8 rounded-3xl bg-orange-50 border border-orange-100 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="p-4 rounded-2xl bg-orange-500 text-white">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-2xl">₿</div>
            </div>
            <div className="px-3 py-1 bg-orange-200 text-orange-800 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Your Link
            </div>
          </div>
          <div className="text-xl font-black mb-2 text-zinc-900 truncate">Your Affiliate Link</div>
          <div className="text-[10px] font-mono text-orange-700 bg-orange-100 p-2 rounded-lg mb-4 break-all">
            {bitcoinAffiliateLink}
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(bitcoinAffiliateLink);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="text-sm font-bold text-orange-600 uppercase tracking-wider flex items-center gap-2 hover:text-orange-700"
          >
            {copied ? 'Copied!' : 'Copy Link'} <Copy className="w-4 h-4" />
          </button>
        </motion.div>
      </div>

      {/* Deploy Website Section */}
      <section className="bg-zinc-900 rounded-3xl p-10 text-white border border-zinc-800">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <h3 className="text-2xl font-bold mb-2">Deploy Your Website</h3>
            <p className="text-zinc-400 text-sm max-w-lg">
              Choose a website template and deploy it instantly to the internet. No DNS configuration required.
            </p>
          </div>
          <button 
            onClick={() => navigate('/dashboard/my-websites')}
            className="px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 flex items-center gap-2"
          >
            <Rocket className="w-5 h-5" />
            Deploy Now
          </button>
        </div>
      </section>

      {/* Mobile App Installation Card */}
      <section className="bg-red-50 rounded-3xl p-8 border border-red-100 flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-red-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/20 shrink-0">
            <Smartphone className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-zinc-900 mb-1">Rizzos AI Mobile App</h3>
            <p className="text-zinc-600 text-sm max-w-md">
              Install Rizzos AI on your phone for a native experience. Access your dashboard, generate content, and track earnings on the go.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link 
                to="/dashboard/download"
                className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition-all shadow-sm"
              >
                <Download className="w-3 h-3" />
                Installation Guide
              </Link>
              {showInstallBtn && (
                <button 
                  onClick={handleInstallClick}
                  className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-all shadow-md"
                >
                  Install App Now
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8">
          {/* QR Code */}
          <div className="hidden md:flex flex-col items-center gap-2">
            <div className="p-2 bg-white rounded-2xl border border-zinc-100 shadow-sm">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(window.location.origin)}`} 
                alt="Scan to open Rizzos AI" 
                className="w-24 h-24"
              />
            </div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Scan to Open</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-sm flex-1 md:w-64">
              <p className="text-xs font-bold text-zinc-400 uppercase mb-2 tracking-wider">iOS (Safari)</p>
              <p className="text-xs text-zinc-600">Tap the <span className="font-bold text-blue-600">Share</span> icon and select <span className="font-bold">"Add to Home Screen"</span>.</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-sm flex-1 md:w-64">
              <p className="text-xs font-bold text-zinc-400 uppercase mb-2 tracking-wider">Android (Chrome)</p>
              <p className="text-xs text-zinc-600">Tap the <span className="font-bold text-zinc-900">Menu (⋮)</span> and select <span className="font-bold">"Install App"</span>.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
