import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Settings as SettingsIcon, Mail, User, Shield, CreditCard, Save, CheckCircle2, Cpu, Coins } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export default function Settings() {
  const [searchParams] = useSearchParams();
  const [userData, setUserData] = useState<any>(null);
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [paypalEmail, setPaypalEmail] = useState('');
  const [btcWalletAddress, setBtcWalletAddress] = useState('');
  const [defaultAffiliateLink, setDefaultAffiliateLink] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'ai'>('profile');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'ai') setActiveTab('ai');
    else if (tab === 'security') setActiveTab('security');
    else setActiveTab('profile');
  }, [searchParams]);

  const [apiKeys, setApiKeys] = useState({
    base44: '',
    replit: '',
    replicate: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser?.uid) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      const affDoc = await getDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid));
      setUserData(userDoc.data());
      setAffiliateData(affDoc.data());
      setPaypalEmail(affDoc.data()?.paypalEmail || '');
      setBtcWalletAddress(affDoc.data()?.btcWalletAddress || '');
      setDefaultAffiliateLink(userDoc.data()?.defaultAffiliateLink || '');
      setApiKeys({
        base44: userDoc.data()?.apiKeys?.base44 || '',
        replit: userDoc.data()?.apiKeys?.replit || '',
        replicate: userDoc.data()?.apiKeys?.replicate || ''
      });
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser?.uid) return;
    setSaving(true);
    setSuccess(false);
    try {
      await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
        paypalEmail: paypalEmail,
        btcWalletAddress: btcWalletAddress
      });
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        defaultAffiliateLink: defaultAffiliateLink,
        apiKeys: apiKeys
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="max-w-4xl space-y-10">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Account Settings</h1>
        <p className="text-zinc-500">Manage your profile, security, and payout information.</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Sidebar Nav */}
        <div className="space-y-2">
          <button 
            onClick={() => setActiveTab('profile')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
              activeTab === 'profile' ? "bg-red-500/10 text-red-600" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50"
            )}
          >
            <User className="w-5 h-5" /> Profile & Payouts
          </button>
          <button 
            onClick={() => setActiveTab('security')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
              activeTab === 'security' ? "bg-red-500/10 text-red-600" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50"
            )}
          >
            <Shield className="w-5 h-5" /> Security
          </button>
          <button 
            onClick={() => setActiveTab('ai')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
              activeTab === 'ai' ? "bg-red-500/10 text-red-600" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50"
            )}
          >
            <Cpu className="w-5 h-5" /> AI API Keys
          </button>
        </div>

        {/* Main Settings Content */}
        <div className="md:col-span-2 space-y-8">
          {activeTab === 'profile' && (
            <form onSubmit={handleSave} className="space-y-8">
              <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
                <h3 className="text-xl font-bold border-b border-zinc-100 pb-4 text-zinc-900">Payout Information</h3>
                <div className="space-y-2">
                  <label htmlFor="paypal-email" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">PayPal Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      id="paypal-email"
                      name="paypal-email"
                      type="email"
                      autoComplete="email"
                      placeholder="your-paypal@email.com"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="btc-wallet" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Bitcoin Wallet Address</label>
                  <div className="relative">
                    <Coins className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      id="btc-wallet"
                      name="btc-wallet"
                      type="text"
                      placeholder="1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"
                      value={btcWalletAddress}
                      onChange={(e) => setBtcWalletAddress(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-xs text-zinc-400">Payment information is only required when you are ready to collect a payout. You can safely remove it at any time.</p>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!auth.currentUser?.uid) return;
                        setSaving(true);
                        try {
                          await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
                            paypalEmail: '',
                            btcWalletAddress: ''
                          });
                          setPaypalEmail('');
                          setBtcWalletAddress('');
                          setSuccess(true);
                          setTimeout(() => setSuccess(false), 3000);
                        } catch (err) {
                          console.error(err);
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="text-xs font-bold text-red-600 hover:text-red-700 transition-colors whitespace-nowrap"
                    >
                      Delete Payout Info
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
                <h3 className="text-xl font-bold border-b border-zinc-100 pb-4 text-zinc-900">Profile Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="settings-username" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Username</label>
                    <input
                      id="settings-username"
                      name="username"
                      type="text"
                      value={userData?.username}
                      disabled
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 text-zinc-400 cursor-not-allowed"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="settings-email" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Email</label>
                    <input
                      id="settings-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={userData?.email}
                      disabled
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 text-zinc-400 cursor-not-allowed"
                    />
                  </div>
                </div>
                <div className="space-y-2 pt-4 border-t border-zinc-100">
                  <label htmlFor="default-affiliate-link" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Default Affiliate Link</label>
                  <input
                    id="default-affiliate-link"
                    name="default-affiliate-link"
                    type="text"
                    autoComplete="url"
                    placeholder="https://your-affiliate-link.com/ref=123"
                    value={defaultAffiliateLink}
                    onChange={(e) => setDefaultAffiliateLink(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                  />
                  <p className="text-xs text-zinc-400">This link will be automatically used when generating new websites.</p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                {success && (
                  <div className="flex items-center gap-2 text-green-600 text-sm font-bold animate-in fade-in slide-in-from-left-2">
                    <CheckCircle2 className="w-5 h-5" /> Settings Saved!
                  </div>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="ml-auto px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'ai' && (
            <form onSubmit={handleSave} className="space-y-8">
              <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
                <h3 className="text-xl font-bold border-b border-zinc-100 pb-4 text-zinc-900">AI Model API Keys</h3>
                <div className="space-y-2">
                  <p className="text-sm text-zinc-500">Enter your own API keys to use custom models and bypass platform limits.</p>
                  <p className="text-xs text-blue-600 font-medium italic bg-blue-50 p-3 rounded-xl border border-blue-100">
                    Note: Rizzos AI Engine and Ghostwriter now include a free built-in engine. You only need to provide a key if you want to use the official Base44 or Replit pro engines.
                  </p>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Rizzos AI Engine API Key</label>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => setApiKeys({...apiKeys, base44: ''})}
                          className="text-[10px] text-red-600 hover:underline"
                        >
                          Clear
                        </button>
                        <a href="https://base44.ai" target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 hover:underline">Get Key</a>
                      </div>
                    </div>
                    <input
                      id="base44-key"
                      name="base44-key"
                      type="password"
                      placeholder="sk-base44-..."
                      value={apiKeys.base44}
                      onChange={(e) => setApiKeys({...apiKeys, base44: e.target.value})}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Rizzos Ghostwriter API Key</label>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => setApiKeys({...apiKeys, replit: ''})}
                          className="text-[10px] text-red-600 hover:underline"
                        >
                          Clear
                        </button>
                        <a href="https://replit.com/ai" target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 hover:underline">Get Key</a>
                      </div>
                    </div>
                    <input
                      id="replit-key"
                      name="replit-key"
                      type="password"
                      placeholder="replit_..."
                      value={apiKeys.replit}
                      onChange={(e) => setApiKeys({...apiKeys, replit: e.target.value})}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Replicate API Token</label>
                      <button 
                        type="button"
                        onClick={() => setApiKeys({...apiKeys, replicate: ''})}
                        className="text-[10px] text-red-600 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                    <input
                      id="replicate-key"
                      name="replicate-key"
                      type="password"
                      placeholder="r8_..."
                      value={apiKeys.replicate}
                      onChange={(e) => setApiKeys({...apiKeys, replicate: e.target.value})}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                {success && (
                  <div className="flex items-center gap-2 text-green-600 text-sm font-bold animate-in fade-in slide-in-from-left-2">
                    <CheckCircle2 className="w-5 h-5" /> API Keys Saved!
                  </div>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="ml-auto px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Saving...' : 'Save API Keys'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
