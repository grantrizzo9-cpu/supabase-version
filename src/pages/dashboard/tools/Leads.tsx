import { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase';
import { ADMIN_EMAIL } from '../../../constants';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { Mail, Clock, Download, Search, Users, UserPlus, Globe, Trash2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { handleFirestoreError, OperationType } from '../../../utils/firestoreErrorHandler';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Leads() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    const adminStatus = auth.currentUser.email === ADMIN_EMAIL;
    setIsAdmin(adminStatus);

    if (adminStatus) {
      // Admins see all leads except their own (as requested)
      const q = query(
        collection(db, 'leads'),
        where('ownerId', '!=', auth.currentUser.uid),
        orderBy('ownerId'),
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        setLeads(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      }, (error) => {
        console.error('Error fetching leads:', error);
        handleFirestoreError(error, OperationType.LIST, 'leads');
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      // Regular users see their referrals as "leads"
      const q = query(
        collection(db, 'affiliateProfiles', auth.currentUser.uid, 'referrals'),
        orderBy('joinedAt', 'desc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        setReferrals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      }, (error) => {
        console.error('Error fetching referrals:', error);
        handleFirestoreError(error, OperationType.LIST, 'referrals');
        setLoading(false);
      });

      return () => unsubscribe();
    }
  }, []);

  const exportData = () => {
    const dataToExport = isAdmin ? leads : referrals;
    const headers = isAdmin 
      ? ['Email', 'Owner', 'Date', 'Source']
      : ['Username', 'Status', 'Joined Date'];
    
    const csvContent = [
      headers.join(','),
      ...dataToExport.map(item => {
        if (isAdmin) {
          return [
            `"${item.email || ''}"`,
            `"${item.ownerId || ''}"`,
            `"${item.createdAt?.toDate ? format(item.createdAt.toDate(), 'yyyy-MM-dd HH:mm') : ''}"`,
            `"${item.source || ''}"`
          ].join(',');
        } else {
          const date = item.joinedAt?.toDate ? item.joinedAt.toDate() : new Date(item.joinedAt);
          return [
            `"${item.referredUsername || ''}"`,
            `"${item.status || ''}"`,
            `"${item.joinedAt ? format(date, 'yyyy-MM-dd HH:mm') : ''}"`
          ].join(',');
        }
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${isAdmin ? 'captured_leads' : 'referred_leads'}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredData = isAdmin 
    ? leads.filter(l => {
        if (l.ownerId === 'admin' || l.ownerId === 'preview') return false;
        return l.email.toLowerCase().includes(searchTerm.toLowerCase());
      })
    : referrals.filter(r => 
        r.referredUsername?.toLowerCase().includes(searchTerm.toLowerCase())
      );

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-10 px-4">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            {isAdmin ? 'Captured Leads (Global)' : 'Your Referred Leads'}
          </h1>
          <p className="text-zinc-500 mt-2">
            {isAdmin 
              ? 'Manage and export all email addresses captured across user websites.' 
              : 'Track the users who signed up using your referral link.'}
          </p>
        </div>
        <button 
          onClick={exportData}
          className="flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-3xl border border-zinc-100 shadow-sm">
          <p className="text-zinc-400 text-sm font-medium mb-1">{isAdmin ? 'Total Leads' : 'Total Referrals'}</p>
          <p className="text-3xl font-bold text-zinc-900">{filteredData.length}</p>
        </div>
        <div className="p-6 bg-white rounded-3xl border border-zinc-100 shadow-sm">
          <p className="text-zinc-400 text-sm font-medium mb-1">Last 24 Hours</p>
          <p className="text-3xl font-bold text-zinc-900">
            {filteredData.filter(item => {
              const date = isAdmin 
                ? (item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt))
                : (item.joinedAt?.toDate ? item.joinedAt.toDate() : new Date(item.joinedAt));
              return date > new Date(Date.now() - 24 * 60 * 60 * 1000);
            }).length}
          </p>
        </div>
        <div className="p-6 bg-white rounded-3xl border border-zinc-100 shadow-sm">
          <p className="text-zinc-400 text-sm font-medium mb-1">Status</p>
          <p className="text-3xl font-bold text-emerald-600">Active</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-zinc-100 flex flex-col md:flex-row gap-4 items-center justify-between bg-zinc-50/30">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input 
              type="text"
              autoComplete="off"
              placeholder={isAdmin ? "Search by email..." : "Search by username..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-red-500 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/50">
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {isAdmin ? 'Email Address' : 'Username'}
                </th>
                {isAdmin && (
                  <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Owner</th>
                )}
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {isAdmin ? 'Captured Date' : 'Joined Date'}
                </th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                  {isAdmin ? 'Source Website' : 'Status'}
                </th>
                {isAdmin && (
                  <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              <AnimatePresence mode="popLayout">
                {filteredData.map((item) => (
                  <motion.tr 
                    key={item.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-zinc-50/30 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                          {isAdmin ? <Mail className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                        </div>
                        <span className="font-medium text-zinc-900">
                          {isAdmin ? item.email : item.referredUsername}
                        </span>
                      </div>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 text-zinc-500 text-sm">
                        <span className="font-mono text-[10px]">{item.ownerId}</span>
                      </td>
                    )}
                    <td className="px-6 py-4 text-zinc-500 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        {(() => {
                          const date = isAdmin ? item.createdAt : item.joinedAt;
                          if (!date) return 'Recently';
                          try {
                            const d = date.toDate ? date.toDate() : new Date(date);
                            return format(d, 'MMM d, yyyy HH:mm');
                          } catch (e) {
                            return 'Recently';
                          }
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {isAdmin ? (
                        <div className="flex items-center gap-2 text-zinc-500 text-sm">
                          <Globe className="w-3 h-3" />
                          <span className="truncate max-w-[200px]">{item.source || 'Direct'}</span>
                        </div>
                      ) : (
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                          item.status === 'Paid' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-zinc-100 text-zinc-500 border-zinc-200"
                        )}>
                          {item.status || 'Active'}
                        </span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredData.length === 0 && !loading && (
            <div className="p-20 text-center space-y-4">
              <div className="w-16 h-16 bg-zinc-50 text-zinc-200 rounded-full flex items-center justify-center mx-auto">
                <Users className="w-8 h-8" />
              </div>
              <p className="text-zinc-500 font-medium">No {isAdmin ? 'leads' : 'referrals'} found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
