import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { ADMIN_EMAILS, PLAN_QUOTAS, getBasePlan } from '../../constants';
import { collection, query, getDocs, doc, getDoc, setDoc, updateDoc, increment, serverTimestamp, where, onSnapshot, orderBy } from 'firebase/firestore';
import { Users, Link as LinkIcon, Copy, Check, TrendingUp, RefreshCw, AlertCircle, Search, ArrowLeft, Zap } from 'lucide-react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Referrals() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<any>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncPlatform, setSyncPlatform] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [dbCheckResults, setDbCheckResults] = useState<any[]>([]);
  const [checkingDb, setCheckingDb] = useState(false);

  useEffect(() => {
    if (!auth.currentUser?.uid) return;

    const userEmail = auth.currentUser.email?.toLowerCase();
    setIsAdmin(userEmail ? ADMIN_EMAILS.map(e => e.toLowerCase()).includes(userEmail) : false);

    // User data snapshot
    const unsubUser = onSnapshot(doc(db, 'users', auth.currentUser.uid), (snapshot) => {
      if (snapshot.exists()) {
        setUserData(prev => ({ ...prev, ...snapshot.data() }));
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `users/${auth.currentUser?.uid}`);
    });

    // Affiliate data snapshot
    const unsubAff = onSnapshot(doc(db, 'affiliateProfiles', auth.currentUser.uid), (snapshot) => {
      if (snapshot.exists()) {
        setUserData(prev => ({ ...prev, ...snapshot.data() }));
      }
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `affiliateProfiles/${auth.currentUser?.uid}`);
    });

    // Referrals snapshot
    const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'), orderBy('joinedAt', 'desc'));
    const unsubRefs = onSnapshot(referralsQuery, (snapshot) => {
      setReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `affiliateProfiles/${auth.currentUser?.uid}/referrals`);
    });

    return () => {
      unsubUser();
      unsubAff();
      unsubRefs();
    };
  }, [auth.currentUser?.uid]);

  const checkSpecificUsers = async () => {
    setCheckingDb(true);
    setSyncMessage('Checking database...');
    const usersToCheck = ['hostproai', 'admin', 'rizzosai'];
    const results = [];

    try {
      console.log('Starting DB check for:', usersToCheck);
      for (const username of usersToCheck) {
        try {
          const q = query(collection(db, 'users'), where('username', '==', username));
          const snapshot = await getDocs(q);
          
          if (!snapshot.empty) {
            const user = snapshot.docs[0].data();
            results.push({
              username,
              exists: true,
              referrer: user.referrer || 'None',
              uid: snapshot.docs[0].id
            });
          } else {
            results.push({
              username,
              exists: false,
              referrer: 'N/A',
              uid: 'N/A'
            });
          }
        } catch (innerErr: any) {
          console.error(`Error checking ${username}:`, innerErr);
          results.push({
            username,
            exists: 'Error',
            referrer: innerErr.message,
            uid: 'Check Console'
          });
        }
      }
      setDbCheckResults(results);
      setSyncMessage('Database check complete.');
    } catch (err: any) {
      console.error('DB Check error:', err);
      setSyncMessage('Critical error during DB check: ' + err.message);
    } finally {
      setCheckingDb(false);
      setTimeout(() => setSyncMessage(''), 3000);
    }
  };

  const syncPlatformEarnings = async () => {
    if (!isAdmin || !auth.currentUser?.uid) return;
    setSyncPlatform(true);
    setSyncMessage('Scanning for missing platform earnings (30% cut)...');
    
    try {
      // Query all paid users where platform cut hasn't been processed
      const usersQuery = query(collection(db, 'users'), where('isPaid', '==', true));
      const usersSnapshot = await getDocs(usersQuery);
      
      let fixedCount = 0;
      let earningsAdded = 0;

      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();
        if (userData.platformCutProcessed) continue;

        const planName = userData.plan || 'Free';
        const planData = PLAN_QUOTAS[getBasePlan(planName)];
        let price = 0;
        
        if (planData && planName !== 'Free') {
          // Use monthly price for earnings calculation (daily * 30)
          price = planData.price * 30;
        }

        if (price > 0) {
          const ownerCut = price * 0.30;
          
          // Update admin earnings
          await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
            totalEarningsAud: increment(ownerCut)
          });
          
          // Mark as processed
          await updateDoc(doc(db, 'users', userDoc.id), {
            platformCutProcessed: true
          });
          
          earningsAdded += ownerCut;
          fixedCount++;
        }
      }
      
      if (fixedCount > 0) {
        setSyncMessage(`Success! Added $${earningsAdded.toFixed(2)} in missing platform cuts from ${fixedCount} users.`);
        // Refresh data
        const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
        setUserData(prev => ({ ...prev, ...affDoc.data() }));
      } else {
        setSyncMessage('All platform earnings are up to date.');
      }
    } catch (err: any) {
      console.error('Platform sync error:', err);
      setSyncMessage('Error during platform sync. Check console.');
    } finally {
      setSyncPlatform(false);
      setTimeout(() => setSyncMessage(''), 5000);
    }
  };

  const syncReferrals = async () => {
    if (!auth.currentUser?.uid || !userData?.username) return;
    setSyncing(true);
    setSyncMessage('Scanning for missing referrals and earnings...');
    
    try {
      // Query users collection for anyone referred by this user
      const usersQuery = query(collection(db, 'users'), where('referrer', '==', userData.username));
      const usersSnapshot = await getDocs(usersQuery);
      
      let fixedCount = 0;
      let earningsAdded = 0;

      for (const userDoc of usersSnapshot.docs) {
        const referredUser = userDoc.data();
        const referredUid = userDoc.id;
        
        // Check if they are already in the referrals subcollection
        const refDocRef = doc(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals', referredUid);
        const refDoc = await getDoc(refDocRef);
        
        const isPaid = referredUser.isPaid === true;
        const planName = referredUser.plan || 'Free';
        
        if (!refDoc.exists()) {
          // Add missing referral record
          const status = isPaid ? 'Paid' : 'Active';
          await setDoc(refDocRef, {
            referredUid: referredUid,
            referredUsername: referredUser.username || 'unknown',
            status: status,
            joinedAt: referredUser.createdAt || serverTimestamp()
          });
          
          // Increment counts
          await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
            activeReferralsCount: increment(1),
            totalReferralsCount: increment(1)
          });
          
          fixedCount++;

          // If they are paid, add commission
          if (isPaid) {
            const commissionRate = userData.commissionRate || 70;
            let price = 0;
            const planData = PLAN_QUOTAS[getBasePlan(planName)];
            if (planData && planName !== 'Free') {
              price = planData.price * 30;
            }
            
            if (price > 0) {
              const commission = price * (commissionRate / 100);
              await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
                totalEarningsAud: increment(commission)
              });
              earningsAdded += commission;
              
              // Update status with commission info
              await updateDoc(refDocRef, {
                status: 'Paid',
                lastCommission: commission,
                lastCommissionAt: new Date().toISOString()
              });
            }
          }
        } else {
          // Record exists, check if status needs update to 'Paid'
          const refData = refDoc.data();
          if (isPaid && refData.status !== 'Paid') {
            const commissionRate = userData.commissionRate || 70;
            let price = 0;
            const planData = PLAN_QUOTAS[getBasePlan(planName)];
            if (planData && planName !== 'Free') {
              price = planData.price * 30;
            }

            if (price > 0) {
              const commission = price * (commissionRate / 100);
              await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
                totalEarningsAud: increment(commission)
              });
              earningsAdded += commission;

              await updateDoc(refDocRef, {
                status: 'Paid',
                lastCommission: commission,
                lastCommissionAt: new Date().toISOString()
              });
            }
          }
        }
      }
      
      if (fixedCount > 0 || earningsAdded > 0) {
        let msg = 'Success! ';
        if (fixedCount > 0) msg += `Found ${fixedCount} missing referrals. `;
        if (earningsAdded > 0) msg += `Added $${earningsAdded.toFixed(2)} in missing commissions.`;
        setSyncMessage(msg);
        
        // Refresh data
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
        setUserData({ ...userDoc.data(), ...affDoc.data() });

        const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
        const snapshot = await getDocs(referralsQuery);
        setReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } else {
        setSyncMessage('No missing referrals or earnings found.');
      }
    } catch (err: any) {
      console.error('Sync error:', err);
      setSyncMessage('Error during sync. Check console.');
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMessage(''), 5000);
    }
  };

  const copyLink = () => {
    const link = `https://rizzosai.com/?ref=${userData?.username}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const referralCount = referrals.length;
  const commissionRate = referralCount >= 10 ? 75 : 70;

  // Admin specific earnings calculation
  const adminPlatformEarnings = userData?.totalEarningsAud || 0; // This needs to be the 30% cut
  const adminReferralEarnings = 0; // This needs to be the 70% cut from their own referrals
  const totalEarnings = adminPlatformEarnings + adminReferralEarnings;

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-10">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Referrals & Earnings</h1>
          <p className="text-zinc-500">Track your growth and manage your affiliate link.</p>
        </div>
        <div className="flex items-center gap-3">
          {userData?.referrer && (
            <div className="px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-xl flex items-center gap-2">
              <span className="text-xs font-bold text-zinc-400 uppercase">Referred By:</span>
              <span className="text-sm font-bold text-zinc-900">{userData.referrer}</span>
            </div>
          )}
          <button
            onClick={syncReferrals}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-bold border border-blue-100 hover:bg-blue-100 transition-all disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", syncing && "animate-spin")} />
            {syncing ? 'Fetching...' : 'Fetch Missing Referrals'}
          </button>
          {isAdmin && (
            <button
              onClick={syncPlatformEarnings}
              disabled={syncPlatform}
              className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-600 rounded-xl text-sm font-bold border border-purple-100 hover:bg-purple-100 transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("w-4 h-4", syncPlatform && "animate-spin")} />
              {syncPlatform ? 'Fetching Platform...' : 'Fetch Platform Earnings (30%)'}
            </button>
          )}
        </div>
      </section>

      {syncMessage && (
        <div className={cn(
          "p-4 rounded-2xl flex items-center gap-3 text-sm font-medium animate-in fade-in slide-in-from-top-2",
          syncMessage.includes('Success') ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-blue-50 text-blue-600 border border-blue-100"
        )}>
          <AlertCircle className="w-5 h-5" />
          {syncMessage}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Total Earnings</div>
          <div className="text-2xl font-bold mb-1 text-zinc-900">${(userData?.totalEarningsAud || 0).toFixed(2)}</div>
          <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest">Paid Out: ${(userData?.paidEarningsAud || 0).toFixed(2)}</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Total Sales</div>
          <div className="text-2xl font-bold mb-1 text-zinc-900">{userData?.paidReferralsCount || 0}</div>
          <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest">Signups: {userData?.totalReferralsCount || 0}</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Commission Rate</div>
          <div className="text-2xl font-bold mb-1 text-zinc-900">{commissionRate}%</div>
          <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest">Next Tier: 75% at 10 Sales</div>
        </div>
        <div className="p-6 rounded-3xl bg-emerald-600 text-white shadow-xl shadow-emerald-600/20 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="text-emerald-100 text-xs font-bold uppercase tracking-widest mb-2 flex items-center gap-2">
              <Zap className="w-3 h-3 animate-pulse" /> Payout Schedule
            </div>
            <div className="text-2xl font-bold mb-1">Daily Payouts</div>
            <div className="text-[10px] text-emerald-100 leading-tight">
              Goal: 15-Minute Instant Payouts <br />
              <span className="opacity-75 italic">Powered by Bitcoin</span>
            </div>
          </div>
          <Zap className="absolute -right-4 -bottom-4 w-24 h-24 text-white/10 group-hover:scale-110 transition-transform" />
        </div>
      </div>

      {/* Admin Database Checker */}
      {isAdmin && (
        <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-zinc-900">Admin Database Checker</h3>
              <p className="text-sm text-zinc-500">Verify specific users in the database.</p>
            </div>
            <button
              onClick={checkSpecificUsers}
              disabled={checkingDb}
              className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {checkingDb ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Fetch User Status
            </button>
          </div>

          {dbCheckResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {dbCheckResults.map((res) => (
                <div key={res.username} className="p-4 bg-white rounded-2xl border border-zinc-100 shadow-sm">
                  <div className="text-sm font-bold text-zinc-900 mb-1">{res.username}</div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Exists:</span>
                      <span className={cn("font-medium", res.exists ? "text-emerald-600" : "text-red-600")}>
                        {res.exists ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Referrer:</span>
                      <span className="font-medium text-zinc-900">{res.referrer}</span>
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate mt-2">
                      UID: {res.uid}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Affiliate Link Card */}
      <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <LinkIcon className="w-6 h-6 text-red-600" />
            <h3 className="text-xl font-bold text-zinc-900">Your Unique Affiliate Link</h3>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold border border-green-100">
            <Check className="w-3 h-3" /> Referral Ready
          </div>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
          <div className="flex-1 w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 text-zinc-600 font-mono text-sm truncate">
            https://rizzosai.com/?ref={userData?.username}
          </div>
          <button
            onClick={copyLink}
            className="w-full md:w-auto px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-2xl">
            <h4 className="font-bold text-emerald-900 mb-2">Profit Mode: First 3 Referrers</h4>
            <p className="text-sm text-emerald-800 leading-relaxed">
              Once the system gets you your first 3 referrers at the level you choose, you'll see how many people simply cannot say no to this offer.
            </p>
          </div>
          <div className="p-6 bg-orange-50 border border-orange-100 rounded-2xl">
            <h4 className="font-bold text-orange-900 mb-2">Bitcoin & Withdrawals</h4>
            <p className="text-sm text-orange-800 leading-relaxed mb-4">
              <strong>Bitcoin is not scary!</strong> <RouterLink to="/crypto-guide" className="font-bold hover:underline">Read our guide here</RouterLink>. You'll need a verified account on an exchange like CoinSpot to withdraw your Bitcoin from your wallet.
            </p>
          </div>
        </div>

        <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-2xl">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <TrendingUp className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-blue-900 uppercase tracking-widest mb-1">2nd-Sale Pass-Up Rule</p>
              <p className="text-[11px] text-blue-700 leading-relaxed">
                To keep the platform growing, your **2nd paid referral** commission is passed up to the admin. 
                You keep up to 90% of the commissions for all other sales, depending on your plan tier (70% - 90%).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Referrals Table */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-3 text-zinc-900">
            <Users className="w-6 h-6 text-blue-600" />
            Recent Referrals
          </h3>
          <div className="text-sm text-zinc-500">
            Total: {referrals.length}
          </div>
        </div>

        <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
          {referrals.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-100">
                    <th className="py-5 px-6 text-sm font-bold text-zinc-400 uppercase tracking-wider">User</th>
                    <th className="py-5 px-6 text-sm font-bold text-zinc-400 uppercase tracking-wider">Status</th>
                    <th className="py-5 px-6 text-sm font-bold text-zinc-400 uppercase tracking-wider">Joined At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {referrals.map((ref) => (
                    <tr key={ref.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="py-5 px-6 font-medium text-zinc-900">{ref.referredUsername}</td>
                      <td className="py-5 px-6">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-xs font-bold border",
                          ref.status === 'Active' ? "bg-green-50 text-green-600 border-green-100" :
                          ref.status === 'Pending' ? "bg-yellow-50 text-yellow-600 border-yellow-100" :
                          "bg-red-50 text-red-600 border-red-100"
                        )}>
                          {ref.status}
                        </span>
                      </td>
                      <td className="py-5 px-6 text-zinc-500">
                        {(() => {
                          if (!ref.joinedAt) return 'N/A';
                          try {
                            const date = typeof ref.joinedAt.toDate === 'function' 
                              ? ref.joinedAt.toDate() 
                              : new Date(ref.joinedAt);
                            
                            if (isNaN(date.getTime())) return 'Invalid Date';
                            return format(date, 'MMM d, yyyy');
                          } catch (e) {
                            return 'Invalid Date';
                          }
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-20 text-center space-y-4">
              <Users className="w-12 h-12 text-zinc-100 mx-auto" />
              <p className="text-zinc-500">No referrals yet. Start sharing your link to earn commissions!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
