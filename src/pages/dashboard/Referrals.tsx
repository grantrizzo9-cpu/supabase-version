import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { collection, query, getDocs, doc, getDoc, setDoc, updateDoc, increment, serverTimestamp, where } from 'firebase/firestore';
import { Users, Link as LinkIcon, Copy, Check, TrendingUp, RefreshCw, AlertCircle, Search } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Referrals() {
  const [userData, setUserData] = useState<any>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [dbCheckResults, setDbCheckResults] = useState<any[]>([]);
  const [checkingDb, setCheckingDb] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser?.uid) return;
      
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
        
        const data = userDoc.data();
        const affData = affDoc.data();
        
        setUserData({ ...data, ...affData });
        
        const userEmail = auth.currentUser.email?.toLowerCase();
        const adminEmail = 'rentapog@gmail.com'.toLowerCase();
        const isSystemAdmin = userEmail === adminEmail;
        
        setIsAdmin(data?.isAdmin || isSystemAdmin);

        const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
        const snapshot = await getDocs(referralsQuery);
        setReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err: any) {
        console.error('Error fetching referral data:', err);
        if (err.code === 'permission-denied') {
          handleFirestoreError(err, OperationType.GET, 'referral-data');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const checkSpecificUsers = async () => {
    setCheckingDb(true);
    setSyncMessage('Checking database...');
    const usersToCheck = ['hostproai', 'rentapog', 'rizzosai'];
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

  const syncReferrals = async () => {
    if (!auth.currentUser?.uid || !userData?.username) return;
    setSyncing(true);
    setSyncMessage('Scanning for missing referrals...');
    
    try {
      // Query users collection for anyone referred by this user
      const usersQuery = query(collection(db, 'users'), where('referrer', '==', userData.username));
      const usersSnapshot = await getDocs(usersQuery);
      
      let fixedCount = 0;
      for (const userDoc of usersSnapshot.docs) {
        const referredUser = userDoc.data();
        // Check if they are already in the referrals subcollection
        const refDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals', userDoc.id));
        
        if (!refDoc.exists()) {
          // Add missing referral record
          await setDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals', userDoc.id), {
            referredUid: userDoc.id,
            referredUsername: referredUser.username || 'unknown',
            status: 'Active',
            joinedAt: referredUser.createdAt || serverTimestamp()
          });
          
          // Increment counts if not already counted (this is a bit tricky, but we'll assume they weren't)
          await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
            activeReferralsCount: increment(1),
            totalReferralsCount: increment(1)
          });
          fixedCount++;
        }
      }
      
      if (fixedCount > 0) {
        setSyncMessage(`Success! Found and added ${fixedCount} missing referrals.`);
        // Refresh referrals list
        const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
        const snapshot = await getDocs(referralsQuery);
        setReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } else {
        setSyncMessage('No missing referrals found.');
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
    const link = `${window.location.origin}/?ref=${userData?.username}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-10">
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
          {isAdmin && (
            <button
              onClick={syncReferrals}
              disabled={syncing}
              className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-bold border border-blue-100 hover:bg-blue-100 transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("w-4 h-4", syncing && "animate-spin")} />
              {syncing ? 'Syncing...' : 'Sync Missing Referrals'}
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-red-50 text-red-600">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="text-2xl font-bold mb-1 text-zinc-900">${userData?.totalEarningsAud || 0}</div>
          <div className="text-sm text-zinc-500">Total Earnings (AUD)</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-blue-50 text-blue-600">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="text-2xl font-bold mb-1 text-zinc-900">{referrals.length}</div>
          <div className="text-sm text-zinc-500">Active Referrals</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-purple-50 text-purple-600">
              <LinkIcon className="w-6 h-6" />
            </div>
          </div>
          <div className="text-2xl font-bold mb-1 text-zinc-900">70%</div>
          <div className="text-sm text-zinc-500">Commission Rate</div>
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
              Check Users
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
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="flex-1 w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 text-zinc-600 font-mono text-sm truncate">
            {window.location.origin}/?ref={userData?.username}
          </div>
          <button
            onClick={copyLink}
            className="w-full md:w-auto px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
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
