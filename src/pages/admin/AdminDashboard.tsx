import { useState, useEffect } from 'react';
import { db, auth } from '../../firebase';
import { ADMIN_EMAIL, ADMIN_EMAILS, getBasePlan, PLAN_QUOTAS, PlanType } from '../../constants';
import { collection, query, getDocs, getDoc, orderBy, updateDoc, doc } from 'firebase/firestore';
import { Shield, Users, DollarSign, Package, Star, Trash2, Search, Mail, Download, Check, X, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import AdminSecurityBot from '../../components/AdminSecurityBot';
import { useNavigate } from 'react-router-dom';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'leads' | 'broadcast' | 'commissions' | 'allReferrals' | 'security' | 'dns' | 'danger' | 'master'>('users');
  const [dnsRecords, setDnsRecords] = useState<any[]>([]);
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastHtml, setBroadcastHtml] = useState('');
  const [broadcastStatus, setBroadcastStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [resetStatus, setResetStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const navigate = useNavigate();

  const [adminCutPercentage, setAdminCutPercentage] = useState<number>(10);
  const [savingMaster, setSavingMaster] = useState(false);
  const [syncingPayments, setSyncingPayments] = useState(false);

  useEffect(() => {
    if (activeTab === 'master' && auth.currentUser?.email === 'rentapog@gmail.com') {
      // Fetch current master settings
      const fetchMasterSettings = async () => {
        try {
          const docSnap = await getDoc(doc(db, 'settings', 'platform'));
          if (docSnap.exists()) {
            setAdminCutPercentage(docSnap.data().adminCutPercentage || 10);
          }
        } catch (e) {
          console.error("Error fetching master settings:", e);
        }
      };
      fetchMasterSettings();
    }
  }, [activeTab]);

  const handleSaveMasterSettings = async () => {
    setSavingMaster(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      await fetch('/api/admin/master-settings', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ adminCutPercentage })
      });
      alert('Master settings saved successfully.');
    } catch (e) {
      console.error(e);
      alert('Failed to save master settings.');
    } finally {
      setSavingMaster(false);
    }
  };

  const handleTestPaymentSync = async () => {
    setSyncingPayments(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/admin/test-payment-sync', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        }
      });
      const data = await res.json();
      alert(data.message || 'Payment sync triggered.');
    } catch (e) {
      console.error(e);
      alert('Failed to trigger payment sync.');
    } finally {
      setSyncingPayments(false);
    }
  };

  const updateUser = async (userId: string, data: any) => {
    try {
      await updateDoc(doc(db, 'users', userId), data);
      setUsers(users.map(u => u.id === userId ? { ...u, ...data } : u));
    } catch (err) {
      console.error('Error updating user:', err);
      alert('Failed to update user.');
    }
  };

  const verifyUser = async (userId: string) => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/admin/verify-user', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ userId })
      });

      if (response.ok) {
        alert('User verified successfully.');
        window.location.reload();
      } else {
        const data = await response.json();
        alert(`Error: ${data.error || 'Failed to verify user'}`);
      }
    } catch (err: any) {
      console.error('Error verifying user:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const deleteUser = async (userId: string, email: string) => {
    console.log(`AdminDashboard: Attempting to delete user ${email} (${userId})`);
    if (!window.confirm(`Are you sure you want to delete user ${email}? This action is irreversible.`)) {
      console.log('AdminDashboard: User deletion cancelled by admin');
      return;
    }

    try {
      const token = await auth.currentUser?.getIdToken();
      console.log('AdminDashboard: ID token fetched for deletion');
      const response = await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ userId })
      });

      console.log('AdminDashboard: Delete user response status:', response.status);
      if (response.ok) {
        setUsers(prev => prev.filter(u => u.id !== userId));
        console.log('AdminDashboard: User removed from local state');
        alert('User deleted successfully.');
      } else {
        const data = await response.json();
        console.error('AdminDashboard: Delete user failed:', data.error);
        alert(`Error: ${data.error || 'Failed to delete user'}`);
      }
    } catch (err: any) {
      console.error('AdminDashboard: Error deleting user:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const deleteLead = async (leadId: string, email: string) => {
    console.log(`AdminDashboard: Attempting to delete lead ${email} (${leadId})`);
    if (!window.confirm(`Are you sure you want to delete lead ${email}?`)) {
      console.log('AdminDashboard: Lead deletion cancelled by admin');
      return;
    }

    try {
      const token = await auth.currentUser?.getIdToken();
      console.log('AdminDashboard: ID token fetched for lead deletion');
      const response = await fetch('/api/admin/delete-lead', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ leadId })
      });

      console.log('AdminDashboard: Delete lead response status:', response.status);
      if (response.ok) {
        setLeads(prev => prev.filter(l => l.id !== leadId));
        console.log('AdminDashboard: Lead removed from local state');
        alert('Lead deleted successfully.');
      } else {
        const data = await response.json();
        console.error('AdminDashboard: Delete lead failed:', data.error);
        alert(`Error: ${data.error || 'Failed to delete lead'}`);
      }
    } catch (err: any) {
      console.error('AdminDashboard: Error deleting lead:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedUserIds.length === 0) return;

    if (!window.confirm(`Are you sure you want to delete ${selectedUserIds.length} selected users? This action is irreversible.`)) {
      return;
    }

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/admin/bulk-delete-users', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ userIds: selectedUserIds })
      });

      if (response.ok) {
        setUsers(prev => prev.filter(u => !selectedUserIds.includes(u.id)));
        setSelectedUserIds([]);
        alert(`${selectedUserIds.length} users deleted successfully.`);
      } else {
        const data = await response.json();
        alert(`Error: ${data.error || 'Failed to delete users'}`);
      }
    } catch (err: any) {
      console.error('Error in bulk delete:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const toggleAllUsers = () => {
    if (selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.filter(u => !ADMIN_EMAILS.includes(u.email)).map(u => u.id));
    }
  };

  useEffect(() => {
    const checkAdmin = async () => {
      console.log('AdminDashboard: checkAdmin called', { currentUser: auth.currentUser?.email });
      if (!auth.currentUser) {
        console.log('AdminDashboard: No currentUser, redirecting to /dashboard');
        navigate('/dashboard');
        return;
      }
      try {
        const token = await auth.currentUser.getIdToken();
        console.log('AdminDashboard: Token fetched');
        const res = await fetch('/api/admin/check-auth', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        console.log('AdminDashboard: API check response', { status: res.status });
        if (!res.ok) {
          console.log('AdminDashboard: API check failed, redirecting to /dashboard');
          navigate('/dashboard');
          return;
        }
        await fetchData();
      } catch (err) {
        console.error('Admin check failed:', err);
        navigate('/dashboard');
      }
    };

    const fetchData = async () => {
      console.log('AdminDashboard: Fetching data...');
      try {
        const usersQuery = query(collection(db, 'users'));
        const leadsQuery = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
        const affiliatesQuery = query(collection(db, 'affiliateProfiles'));
        
        const [usersSnapshot, leadsSnapshot, affiliatesSnapshot] = await Promise.all([
          getDocs(usersQuery),
          getDocs(leadsQuery),
          getDocs(affiliatesQuery)
        ]);

        console.log(`AdminDashboard: Found ${usersSnapshot.docs.length} users, ${leadsSnapshot.docs.length} leads, and ${affiliatesSnapshot.docs.length} affiliates.`);
        const userData = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        console.log('AdminDashboard: Users data:', userData);
        setUsers(userData);
        setLeads(leadsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setAffiliates(affiliatesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        // Fetch system health
        const healthRes = await fetch('/api/admin/health');
        if (healthRes.ok) {
          setSystemHealth(await healthRes.json());
        }

        // Fetch DNS records
        const token = await auth.currentUser.getIdToken();
        const dnsRes = await fetch('/api/admin/dns/records', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (dnsRes.ok) {
          const dnsData = await dnsRes.json();
          setDnsRecords(dnsData.result || []);
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching admin data:', err);
        setLoading(false);
      }
    };

    checkAdmin();
  }, []);

  const exportLeads = () => {
    const headers = ['Name', 'Email', 'Source', 'Date'];
    const csvContent = [
      headers.join(','),
      ...leads.map(lead => [
        `"${lead.name || ''}"`,
        `"${lead.email || ''}"`,
        `"${lead.source || ''}"`,
        `"${lead.createdAt ? format(lead.createdAt.toDate(), 'yyyy-MM-dd HH:mm:ss') : ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `rizzosai_leads_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setBroadcastStatus('sending');
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({
          subject: broadcastSubject,
          html: broadcastHtml
        })
      });
      if (response.ok) {
        setBroadcastStatus('success');
        setBroadcastSubject('');
        setBroadcastHtml('');
        setTimeout(() => setBroadcastStatus('idle'), 3000);
      } else {
        setBroadcastStatus('error');
      }
    } catch (err) {
      setBroadcastStatus('error');
    }
  };

  const handleTestEmail = async () => {
    const testTo = window.prompt('Enter email address to send test to:', auth.currentUser?.email || '');
    if (!testTo) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/admin/test-email', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({
          to: testTo,
          subject: broadcastSubject || 'Rizzos AI Test Email',
          message: broadcastHtml || '<p>This is a test email from your Rizzos AI server configuration.</p>'
        })
      });

      if (response.ok) {
        alert('Test email sent successfully! Check your inbox.');
      } else {
        const data = await response.json();
        alert(`Error: ${data.error || 'Failed to send test email'}`);
      }
    } catch (err: any) {
      console.error('Error sending test email:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const handleResetUsers = async () => {
    if (!window.confirm('CRITICAL WARNING: This will delete EVERY user in the database except for you. This action is irreversible. Are you absolutely sure?')) {
      return;
    }

    const doubleCheck = window.prompt('Type "DELETE ALL USERS" to confirm:');
    if (doubleCheck !== 'DELETE ALL USERS') {
      alert('Confirmation failed. Action cancelled.');
      return;
    }

    setResetStatus('loading');
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/admin/reset-users', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        }
      });

      if (response.ok) {
        const data = await response.json();
        setResetStatus('success');
        alert(`Successfully deleted ${data.deletedCount} users. The database has been reset.`);
        window.location.reload();
      } else {
        setResetStatus('error');
        const data = await response.json();
        alert(`Error: ${data.error || 'Failed to reset users'}`);
      }
    } catch (err: any) {
      setResetStatus('error');
      alert(`Error: ${err.message}`);
    } finally {
      setResetStatus('idle');
    }
  };

  // Admin status is now strictly email-based (ADMIN_EMAIL)
  // No more manual admin toggling

  const filteredUsers = users.filter(u => 
    u.username?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredLeads = leads.filter(l => 
    l.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    l.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-10">
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Admin Control Center</h1>
          <p className="text-zinc-500">Manage users, leads, and platform-wide settings.</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={async () => {
              const token = await auth.currentUser?.getIdToken();
              const res = await fetch('/api/btcpay/sync-payments', {
                method: 'POST',
                headers: { 
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: auth.currentUser?.uid, email: auth.currentUser?.email })
              });
              const data = await res.json();
              alert(data.message || 'Sync complete');
            }}
            className="px-4 py-2 bg-orange-100 text-orange-600 text-xs font-bold rounded-full hover:bg-orange-200 transition-all"
          >
            Sync My Payments
          </button>
          <button 
            onClick={() => {
              setLoading(true);
              // The useEffect will trigger again if we use a state dependency, 
              // but here we can just call a refresh function.
              window.location.reload();
            }}
            className="px-4 py-2 bg-zinc-100 text-zinc-600 text-xs font-bold rounded-full hover:bg-zinc-200 transition-all"
          >
            Refresh Data
          </button>
          <div className="px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full text-red-600 text-xs font-bold uppercase tracking-widest">
            Admin Access Active
          </div>
        </div>
      </section>

      {/* Admin Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Total Users</div>
          <div className="text-3xl font-bold text-zinc-900">{users.length}</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Email Leads</div>
          <div className="text-3xl font-bold text-red-600">{leads.length}</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Paid Subscribers</div>
          <div className="text-3xl font-bold text-blue-600">{users.filter(u => u.isPaid).length}</div>
        </div>
        <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
          <div className="text-zinc-400 text-sm mb-2">Active Affiliates</div>
          <div className="text-3xl font-bold text-purple-600">{users.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-zinc-100">
        <button 
          onClick={() => setActiveTab('users')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'users' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          Users ({users.length})
        </button>
        <button 
          onClick={() => setActiveTab('leads')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'leads' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          Email Leads ({leads.length})
        </button>
        <button 
          onClick={() => setActiveTab('broadcast')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'broadcast' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          Send Broadcast
        </button>
        <button 
          onClick={() => setActiveTab('commissions')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'commissions' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          Commissions
        </button>
        <button 
          onClick={() => setActiveTab('dns')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'dns' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          DNS
        </button>
        <button 
          onClick={() => setActiveTab('allReferrals')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'allReferrals' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          All Referrals
        </button>
        <button 
          onClick={() => setActiveTab('security')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2",
            activeTab === 'security' ? "border-red-600 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-600"
          )}
        >
          Security
        </button>
        <button 
          onClick={() => setActiveTab('danger')}
          className={cn(
            "pb-4 px-2 text-sm font-bold transition-all border-b-2 text-red-500",
            activeTab === 'danger' ? "border-red-600" : "border-transparent hover:text-red-600"
          )}
        >
          Danger Zone
        </button>
        {auth.currentUser?.email === 'rentapog@gmail.com' && (
          <button 
            onClick={() => setActiveTab('master')}
            className={cn(
              "pb-4 px-2 text-sm font-bold transition-all border-b-2 text-purple-600",
              activeTab === 'master' ? "border-purple-600" : "border-transparent hover:text-purple-600"
            )}
          >
            Master Settings
          </button>
        )}
      </div>

      {activeTab !== 'broadcast' && activeTab !== 'commissions' && activeTab !== 'allReferrals' && activeTab !== 'security' && activeTab !== 'master' && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder={activeTab === 'users' ? "Search users..." : "Search leads..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-2.5 pl-11 pr-4 focus:outline-none focus:border-red-500 transition-colors text-sm text-zinc-900"
              />
            </div>
            {activeTab === 'users' && selectedUserIds.length > 0 && (
              <button
                onClick={handleBulkDelete}
                className="px-4 py-2.5 bg-red-600 text-white text-sm font-bold rounded-xl hover:bg-red-700 transition-all flex items-center gap-2 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" /> Delete ({selectedUserIds.length})
              </button>
            )}
          </div>
          {activeTab === 'leads' && (
            <button 
              onClick={exportLeads}
              className="px-6 py-2.5 bg-zinc-900 text-white text-sm font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}
        </div>
      )}

      {activeTab === 'users' ? (
        <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/50">
                  <th className="py-5 px-6 w-10">
                    <input 
                      type="checkbox"
                      checked={selectedUserIds.length === filteredUsers.filter(u => !ADMIN_EMAILS.includes(u.email)).length && filteredUsers.length > 0}
                      onChange={toggleAllUsers}
                      className="rounded border-zinc-300 text-red-600 focus:ring-red-500"
                    />
                  </th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">User</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Plan</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Referrer</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Joined</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className={cn("hover:bg-zinc-50 transition-colors", selectedUserIds.includes(user.id) && "bg-red-50/50")}>
                    <td className="py-5 px-6">
                      {!ADMIN_EMAILS.includes(user.email) && (
                        <input 
                          type="checkbox"
                          checked={selectedUserIds.includes(user.id)}
                          onChange={() => toggleUserSelection(user.id)}
                          className="rounded border-zinc-300 text-red-600 focus:ring-red-500"
                        />
                      )}
                    </td>
                    <td className="py-5 px-6">
                      <div className="font-medium text-zinc-900">{user.username}</div>
                      <div className="text-xs text-zinc-500">{user.email}</div>
                    </td>
                    <td className="py-5 px-6">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateUser(user.id, { isPaid: !user.isPaid })}
                          className={cn(
                            "p-1 rounded-md border",
                            user.isPaid ? "bg-red-500/10 text-red-600 border-red-500/20" : "bg-zinc-100 text-zinc-400 border-zinc-200"
                          )}
                        >
                          {user.isPaid ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                        </button>
                        <select
                          value={user.plan || 'Free'}
                          onChange={(e) => {
                            const newPlan = e.target.value;
                            const basePlan = getBasePlan(newPlan);
                            const planData = PLAN_QUOTAS[basePlan as PlanType];
                            updateUser(user.id, { 
                              plan: newPlan,
                              level: planData?.level || 0,
                              isPaid: newPlan !== 'Free'
                            });
                          }}
                          className="bg-zinc-50 border border-zinc-100 rounded-md text-[10px] font-bold uppercase tracking-tighter p-1"
                        >
                          {['Free', 'Starter Daily', 'Starter Weekly', 'Starter Monthly', 'Basic Daily', 'Basic Weekly', 'Basic Monthly', 'Pro Daily', 'Pro Weekly', 'Pro Monthly', 'Diamond', 'Diamond Daily', 'Diamond Weekly', 'Diamond Monthly', 'Elite Daily', 'Elite Weekly', 'Elite Monthly', 'Franchise Daily', 'Franchise Weekly', 'Franchise Monthly', 'Franchise 2 Daily', 'Franchise 2 Weekly', 'Franchise 2 Monthly', 'Franchise 3 Daily', 'Franchise 3 Weekly', 'Franchise 3 Monthly', 'Website Builder', 'Professional AI Website Builder'].map(plan => (
                            <option key={plan} value={plan}>{plan}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-5 px-6 text-sm text-zinc-500">{user.referrer || 'None'}</td>
                    <td className="py-5 px-6 text-sm text-zinc-500">
                      {user.createdAt ? format(user.createdAt.toDate(), 'MMM d, yyyy') : 'N/A'}
                    </td>
                    <td className="py-5 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {ADMIN_EMAILS.includes(user.email) && (
                          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600" title="System Administrator">
                            <Star className="w-4 h-4" fill="currentColor" />
                          </div>
                        )}
                        {!ADMIN_EMAILS.includes(user.email) && (
                          <button 
                            onClick={() => verifyUser(user.id)}
                            className="p-2 bg-zinc-100 text-zinc-400 hover:text-emerald-600 rounded-lg transition-colors"
                            title="Manually Verify Email"
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </button>
                        )}
                        {!ADMIN_EMAILS.includes(user.email) && (
                          <button 
                            onClick={() => deleteUser(user.id, user.email)}
                            className="p-2 bg-zinc-100 text-zinc-400 hover:text-red-600 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'leads' ? (
        <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/50">
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Lead</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Source</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Subscribed</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-zinc-50 transition-colors">
                    <td className="py-5 px-6">
                      <div className="font-medium text-zinc-900">{lead.name || 'Anonymous'}</div>
                      <div className="text-xs text-zinc-500">{lead.email}</div>
                    </td>
                    <td className="py-5 px-6">
                      <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20 uppercase tracking-tighter">
                        {lead.source}
                      </span>
                    </td>
                    <td className="py-5 px-6 text-sm text-zinc-500">
                      {lead.createdAt ? format(lead.createdAt.toDate(), 'MMM d, yyyy HH:mm') : 'N/A'}
                    </td>
                    <td className="py-5 px-6 text-right">
                      <button 
                        onClick={() => deleteLead(lead.id, lead.email)}
                        className="p-2 bg-zinc-100 text-zinc-400 hover:text-red-600 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredLeads.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-20 text-center text-zinc-400">
                      <Mail className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      <p>No leads found matching your search.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'commissions' ? (
        <div className="space-y-6">
          {/* Admin Platform Earnings Card */}
          {affiliates.find(a => users.find(u => u.id === a.id)?.email && ADMIN_EMAILS.includes(users.find(u => u.id === a.id)!.email)) && (
            <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg">
              <div className="text-blue-100 text-sm mb-2">Admin Platform Earnings (30% Cut)</div>
              <div className="text-4xl font-bold">
                ${(affiliates.find(a => users.find(u => u.id === a.id)?.email && ADMIN_EMAILS.includes(users.find(u => u.id === a.id)!.email))?.totalEarningsAud || 0).toFixed(2)}
              </div>
              <div className="text-sm text-blue-200 mt-2">Total earnings from platform commissions.</div>
            </div>
          )}

          <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/50">
                    <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Affiliate</th>
                    <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Bitcoin Wallet</th>
                    <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Referrals</th>
                    <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Commission Rate</th>
                    <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider text-right">Total Earnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {affiliates.map((aff) => {
                    const user = users.find(u => u.id === aff.id);
                    return (
                      <tr key={aff.id} className="hover:bg-zinc-50 transition-colors">
                        <td className="py-5 px-6">
                          <div className="font-medium text-zinc-900">{user?.username || 'Unknown'}</div>
                          <div className="text-xs text-zinc-500">{user?.email || 'N/A'}</div>
                        </td>
                        <td className="py-5 px-6">
                          <div className="text-xs font-mono text-zinc-500 bg-zinc-50 p-1 rounded border border-zinc-100 truncate max-w-[200px]" title={aff.btcWalletAddress}>
                            {aff.btcWalletAddress || 'No Wallet Set'}
                          </div>
                        </td>
                        <td className="py-5 px-6 text-sm text-zinc-500">{aff.totalReferralsCount || 0}</td>
                        <td className="py-5 px-6 text-sm text-zinc-500">{aff.commissionRate || 70}%</td>
                        <td className="py-5 px-6 text-right font-bold text-zinc-900">${(aff.totalEarningsAud || 0).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'allReferrals' ? (
        <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/50">
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">User</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Referrer</th>
                  <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Joined At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-zinc-50 transition-colors">
                    <td className="py-5 px-6">
                      <div className="font-medium text-zinc-900">{user.username}</div>
                      <div className="text-xs text-zinc-500">{user.email}</div>
                    </td>
                    <td className="py-5 px-6 text-sm text-zinc-500">{user.referrer || 'None'}</td>
                    <td className="py-5 px-6 text-sm text-zinc-500">
                      {user.createdAt ? format(user.createdAt.toDate(), 'MMM d, yyyy') : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'security' ? (
        <div className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
              <div className="text-zinc-400 text-sm mb-2">IP Whitelist</div>
              <div className="text-xl font-bold text-zinc-900">Active</div>
              <div className="text-xs text-zinc-500 mt-2">Only authorized IPs can access this panel.</div>
            </div>
            <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
              <div className="text-zinc-400 text-sm mb-2">Secret Code</div>
              <div className="text-xl font-bold text-zinc-900">Enabled</div>
              <div className="text-xs text-zinc-500 mt-2">Secondary authentication layer active.</div>
            </div>
            <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
              <div className="text-zinc-400 text-sm mb-2">Security Alerts</div>
              <div className="text-xl font-bold text-red-600">Live</div>
              <div className="text-xs text-zinc-500 mt-2">Email notifications sent on blocked attempts.</div>
            </div>
          </div>

          {systemHealth && (
            <div className="p-8 rounded-[32px] bg-zinc-900 text-white shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <Shield className="w-6 h-6 text-red-500" />
                <h3 className="text-xl font-bold">System Health Overview</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {Object.entries(systemHealth.services).map(([service, status]) => (
                  <div key={service} className="p-4 rounded-2xl bg-zinc-800 border border-zinc-700">
                    <div className="text-[10px] text-zinc-400 uppercase tracking-widest mb-1">{service}</div>
                    <div className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", status ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-red-500")} />
                      <span className="text-xs font-bold">{status ? 'ONLINE' : 'OFFLINE'}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-500">
                <span>Last Check: {new Date(systemHealth.timestamp).toLocaleString()}</span>
                <span>Environment: {systemHealth.env.nodeEnv}</span>
              </div>
            </div>
          )}
          
          <AdminSecurityBot />
        </div>
      ) : activeTab === 'dns' ? (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
          <h2 className="text-xl font-bold mb-4">DNS Management</h2>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/50">
                <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Name</th>
                <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Type</th>
                <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Content</th>
                <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider">Proxied</th>
                <th className="py-5 px-6 text-xs font-bold text-zinc-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {dnsRecords.map((record: any) => (
                <tr key={record.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="py-5 px-6">{record.name}</td>
                  <td className="py-5 px-6">{record.type}</td>
                  <td className="py-5 px-6">{record.content}</td>
                  <td className="py-5 px-6">{record.proxied ? 'Yes' : 'No'}</td>
                  <td className="py-5 px-6 text-right">
                    <button 
                      onClick={async () => {
                        const token = await auth.currentUser?.getIdToken();
                        await fetch('/api/admin/dns/update', {
                          method: 'POST',
                          headers: { 
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                          },
                          body: JSON.stringify({
                            recordId: record.id,
                            type: record.type,
                            name: record.name,
                            content: record.content,
                            proxied: !record.proxied
                          })
                        });
                        // Refresh records
                        const dnsRes = await fetch('/api/admin/dns/records', {
                          headers: { 'Authorization': `Bearer ${token}` }
                        });
                        const dnsData = await dnsRes.json();
                        setDnsRecords(dnsData.result || []);
                      }}
                      className="text-blue-600 hover:underline"
                    >
                      Toggle Proxy
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'master' && auth.currentUser?.email === 'rentapog@gmail.com' ? (
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="p-8 rounded-[32px] bg-purple-50 border border-purple-100 shadow-sm">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 rounded-2xl bg-purple-500 text-white">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-purple-900">Master Settings</h3>
                <p className="text-purple-600/70">Strictly restricted to rentapog@gmail.com</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-white border border-purple-100">
                <h4 className="font-bold text-zinc-900 mb-2">Franchise Commission Cut</h4>
                <p className="text-sm text-zinc-500 mb-4">
                  Adjust the percentage of revenue that goes to the platform admin (you). 
                  Currently set to {adminCutPercentage}%.
                </p>
                <div className="flex items-center gap-4 mb-6">
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={adminCutPercentage}
                    onChange={(e) => setAdminCutPercentage(Number(e.target.value))}
                    className="flex-1 accent-purple-600"
                  />
                  <span className="font-bold text-xl text-purple-600 w-16 text-right">{adminCutPercentage}%</span>
                </div>
                <button
                  onClick={handleSaveMasterSettings}
                  disabled={savingMaster}
                  className="w-full py-4 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 transition-all disabled:opacity-50"
                >
                  {savingMaster ? 'Saving...' : 'Save Percentage'}
                </button>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-purple-100">
                <h4 className="font-bold text-zinc-900 mb-2">Test Bitcoin Payment Trigger</h4>
                <p className="text-sm text-zinc-500 mb-6">
                  Simulate a successful daily payment sync to verify that the system is correctly checking invoices and activating users. This does not move real Bitcoin, it just triggers the backend verification logic.
                </p>
                <button
                  onClick={handleTestPaymentSync}
                  disabled={syncingPayments}
                  className="w-full py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all disabled:opacity-50"
                >
                  {syncingPayments ? 'Syncing...' : 'Trigger Payment Sync'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'danger' ? (
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="p-8 rounded-[32px] bg-red-50 border border-red-100 shadow-sm">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 rounded-2xl bg-red-500 text-white">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-red-900">Danger Zone</h3>
                <p className="text-red-600/70">Critical system actions. Use with extreme caution.</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-white border border-red-100">
                <h4 className="font-bold text-zinc-900 mb-2">Reset User Database</h4>
                <p className="text-sm text-zinc-500 mb-6">
                  This will permanently delete all user accounts, affiliate profiles, and associated data. 
                  Your admin account (<span className="font-bold">{ADMIN_EMAIL}</span>) will be preserved.
                </p>
                <button
                  onClick={handleResetUsers}
                  disabled={resetStatus === 'loading'}
                  className={cn(
                    "w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2",
                    resetStatus === 'loading' ? "bg-zinc-100 text-zinc-400 cursor-not-allowed" : "bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/20"
                  )}
                >
                  {resetStatus === 'loading' ? (
                    <>
                      <div className="w-5 h-5 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
                      Processing Reset...
                    </>
                  ) : (
                    "Delete All Users & Reset Platform"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto bg-white border border-zinc-100 rounded-[32px] p-10 shadow-sm">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 rounded-2xl bg-red-500/10 text-red-600">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Email Broadcast</h3>
              <p className="text-zinc-500">Send a message to all {leads.length} leads.</p>
            </div>
          </div>
          <form onSubmit={handleBroadcast} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700">Subject Line</label>
              <input 
                type="text"
                required
                value={broadcastSubject}
                onChange={(e) => setBroadcastSubject(e.target.value)}
                placeholder="e.g. Big News from Rizzosai!"
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700">Email Content (HTML supported)</label>
              <textarea 
                required
                value={broadcastHtml}
                onChange={(e) => setBroadcastHtml(e.target.value)}
                placeholder="Hello {{name}}, check out our new features..."
                rows={12}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 focus:outline-none focus:border-red-500 transition-colors font-mono text-sm"
              />
              <p className="text-xs text-zinc-400 italic">Use {"{{name}}"} to insert the subscriber's name.</p>
            </div>
            <div className="flex gap-4">
              <button 
                type="button"
                onClick={handleTestEmail}
                disabled={broadcastStatus === 'sending'}
                className="flex-1 py-4 bg-zinc-100 text-zinc-600 font-bold rounded-2xl hover:bg-zinc-200 transition-all"
              >
                Send Test Email
              </button>
              <button 
                type="submit"
                disabled={broadcastStatus === 'sending'}
                className={cn(
                  "flex-[2] py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2",
                  broadcastStatus === 'sending' ? "bg-zinc-100 text-zinc-400 cursor-not-allowed" :
                  broadcastStatus === 'success' ? "bg-emerald-500 text-white" :
                  broadcastStatus === 'error' ? "bg-red-500 text-white" :
                  "bg-zinc-900 text-white hover:bg-zinc-800"
                )}
              >
                {broadcastStatus === 'sending' ? (
                  <>
                    <div className="w-5 h-5 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
                    Sending to {leads.length} leads...
                  </>
                ) : broadcastStatus === 'success' ? (
                  "Broadcast Sent Successfully!"
                ) : broadcastStatus === 'error' ? (
                  "Error Sending Broadcast"
                ) : (
                  "Send Broadcast Now"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
