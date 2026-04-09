import { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { db, auth } from '../../../firebase';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { Mail, Trash2, Clock, Globe, Download, Search, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export default function Leads() {
  console.log('Leads component rendering');
  const context = useOutletContext<{ userPlan: string | null }>();
  console.log('Leads context:', context);
  const { userPlan } = context || {};
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const isUpgraded = userPlan?.toLowerCase().includes('pro') || 
                     userPlan?.toLowerCase().includes('diamond') || 
                     userPlan?.toLowerCase().includes('elite') ||
                     userPlan?.toLowerCase() === 'professional ai website builder';

  useEffect(() => {
    if (!auth.currentUser?.uid || !isUpgraded) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'leads'),
      where('ownerId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLeads(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
      setError(null);
    }, (err) => {
      console.error("Error fetching leads:", err);
      setError("Failed to load leads. This might be due to a missing database index. Please wait a few minutes or try again.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isUpgraded]);

  if (!isUpgraded) {
    return (
      <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm text-center">
        <h2 className="text-2xl font-bold mb-4">Upgrade Required</h2>
        <p className="text-zinc-500 mb-6">Please upgrade to Pro or Diamond to access your captured leads.</p>
        <Link to="/pricing" className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all">
          Upgrade Now
        </Link>
      </div>
    );
  }

  const handleDelete = async (leadId: string) => {
    if (!confirm("Are you sure you want to delete this lead?")) return;
    try {
      await deleteDoc(doc(db, 'leads', leadId));
    } catch (err) {
      console.error("Error deleting lead:", err);
    }
  };

  const exportLeads = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Email,Date,Source\n"
      + leads.map(l => `${l.email},${format(l.createdAt?.toDate() || new Date(), 'yyyy-MM-dd HH:mm')},${l.source || 'Direct'}`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `leads_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLeads = leads.filter(l => 
    l.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-10 px-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold text-zinc-900">Captured Leads</h2>
          <p className="text-zinc-500">Manage and export the email addresses captured from your websites.</p>
        </div>
        <button 
          onClick={exportLeads}
          className="flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-900/10"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-2">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Total Leads</p>
          <p className="text-4xl font-bold text-zinc-900">{leads.length}</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-2">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Last 24 Hours</p>
          <p className="text-4xl font-bold text-zinc-900">
            {leads.filter(l => l.createdAt?.toDate() > new Date(Date.now() - 86400000)).length}
          </p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm space-y-2">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Conversion Rate</p>
          <p className="text-4xl font-bold text-zinc-900">--</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-zinc-100 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-zinc-100 bg-zinc-50/50 flex flex-col md:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="lead-search" className="sr-only">Search Leads</label>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              id="lead-search"
              name="search"
              type="text"
              autoComplete="off"
              placeholder="Search by email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-red-500 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <button className="p-3 text-zinc-500 hover:bg-zinc-100 rounded-xl transition-all">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/50">
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Email Address</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Captured Date</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Source Website</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              <AnimatePresence mode="popLayout">
                {filteredLeads.map((lead) => (
                  <motion.tr 
                    key={lead.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-zinc-50/30 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                          <Mail className="w-4 h-4" />
                        </div>
                        <span className="font-medium text-zinc-900">{lead.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-zinc-500 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        {lead.createdAt ? format(lead.createdAt.toDate(), 'MMM d, yyyy HH:mm') : 'Recently'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-zinc-500 text-sm">
                        <Globe className="w-3 h-3" />
                        <span className="truncate max-w-[200px]">{lead.source || 'Direct'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleDelete(lead.id)}
                        className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          
          {filteredLeads.length === 0 && !loading && (
            <div className="py-20 text-center space-y-4">
              <Mail className="w-12 h-12 text-zinc-200 mx-auto" />
              <p className="text-zinc-400 font-medium">No leads found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
