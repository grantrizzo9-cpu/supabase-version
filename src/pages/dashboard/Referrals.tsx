import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import { Users, Link as LinkIcon, Copy, Check, TrendingUp } from 'lucide-react';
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

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser?.uid) return;
      
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setUserData(userDoc.data());

      const referralsQuery = query(collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'));
      const snapshot = await getDocs(referralsQuery);
      setReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      setLoading(false);
    };
    fetchData();
  }, []);

  const copyLink = () => {
    const link = `${window.location.origin}/auth?ref=${userData?.username}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Referrals & Earnings</h1>
        <p className="text-zinc-500">Track your growth and manage your affiliate link.</p>
      </section>

      {/* Affiliate Link Card */}
      <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <LinkIcon className="w-6 h-6 text-red-600" />
          <h3 className="text-xl font-bold text-zinc-900">Your Unique Affiliate Link</h3>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="flex-1 w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 text-zinc-600 font-mono text-sm truncate">
            {window.location.origin}/auth?ref={userData?.username}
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
                        {ref.joinedAt ? format(ref.joinedAt.toDate(), 'MMM d, yyyy') : 'N/A'}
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
