import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Settings as SettingsIcon, Mail, User, Shield, CreditCard, Save, CheckCircle2, Cpu, Coins, AlertCircle, Zap, ArrowLeft, BookOpen, ShieldCheck, MailPlus, Newspaper } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { validateBitcoinAddress } from '../../utils/bitcoinValidator';
import { ADMIN_EMAILS } from '../../constants';

export default function Settings() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [userData, setUserData] = useState<any>(null);
  const isAdmin = ADMIN_EMAILS.includes(userData?.email);
  const isFranchise = userData?.plan === 'Franchise';
  const [customPrice, setCustomPrice] = useState<number | ''>(userData?.customPrice || '');
  const [affiliateData, setAffiliateData] = useState<any>(null);
  const [btcWalletAddress, setBtcWalletAddress] = useState('');
  const [lightningAddress, setLightningAddress] = useState('');
  const [btcError, setBtcError] = useState<string | null>(null);
  const [lnError, setLnError] = useState<string | null>(null);
  const [defaultAffiliateLink, setDefaultAffiliateLink] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'ai' | 'integrations'>('profile');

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
      setBtcWalletAddress(affDoc.data()?.btcWalletAddress || '');
      setLightningAddress(affDoc.data()?.lightningAddress || '');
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

    // Validate BTC Address if not empty
    if (btcWalletAddress.trim() !== '') {
      const validation = validateBitcoinAddress(btcWalletAddress.trim());
      if (!validation.isValid) {
        setBtcError(validation.error || 'Invalid Bitcoin address');
        return;
      }
    }
    setBtcError(null);

    // Validate Lightning Address if not empty (basic email-like check)
    if (lightningAddress.trim() !== '') {
      const lnRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!lnRegex.test(lightningAddress.trim())) {
        setLnError('Invalid Lightning Address format (e.g. user@getalby.com)');
        return;
      }
    }
    setLnError(null);

    setSaving(true);
    setSuccess(false);
    try {
      if (isFranchise && customPrice !== '' && customPrice < 5) {
        setBtcError('Minimum price is $5');
        setSaving(false);
        return;
      }
      
      await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
        btcWalletAddress: btcWalletAddress,
        lightningAddress: lightningAddress
      });
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        defaultAffiliateLink: defaultAffiliateLink,
        sharingDomain: userData?.sharingDomain || '',
        apiKeys: apiKeys,
        customPrice: isFranchise ? customPrice : null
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
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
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

          {isAdmin && (
            <button 
              onClick={() => setActiveTab('integrations')}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
                activeTab === 'integrations' ? "bg-red-500/10 text-red-600" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50"
              )}
            >
              <MailPlus className="w-5 h-5" /> Integrations
            </button>
          )}
        </div>

        {/* Main Settings Content */}
        <div className="md:col-span-2 space-y-8">
          {activeTab === 'profile' && (
            <form onSubmit={handleSave} className="space-y-8">
              <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
                <h3 className="text-xl font-bold border-b border-zinc-100 pb-4 text-zinc-900 flex items-center justify-between">
                  Payout Information
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded uppercase tracking-wider animate-pulse">Daily Payouts Active</span>
                    <button 
                      type="button"
                      onClick={() => navigate('/crypto-guide')}
                      className="text-[10px] font-bold text-red-600 hover:underline uppercase tracking-widest flex items-center gap-1"
                    >
                      <BookOpen className="w-3 h-3" /> Security Guide
                    </button>
                  </div>
                </h3>
                
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-red-700 font-bold text-xs uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" /> Critical: Secure Your Payouts
                  </div>
                  <p className="text-[11px] text-red-800 leading-relaxed">
                    The Bitcoin address below is where your commissions will be sent. <strong>Never</strong> use an exchange address for long-term storage. We strongly recommend using a private wallet like <a href="https://shop.ledger.com/?referral_id=TODO" target="_blank" rel="noopener noreferrer" className="underline font-bold">Ledger</a> or <a href="https://trezor.io/?offer_id=TODO" target="_blank" rel="noopener noreferrer" className="underline font-bold">Trezor</a>.
                  </p>
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="btc-wallet" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Bitcoin Wallet Address</label>
                  <div className="relative">
                    <Coins className={cn(
                      "absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors",
                      btcError ? "text-red-500" : "text-zinc-400"
                    )} />
                    <input
                      id="btc-wallet"
                      name="btc-wallet"
                      type="text"
                      placeholder="1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"
                      value={btcWalletAddress}
                      onChange={(e) => {
                        setBtcWalletAddress(e.target.value);
                        if (btcError) setBtcError(null);
                      }}
                      className={cn(
                        "w-full bg-zinc-50 border rounded-xl py-3.5 pl-12 pr-4 focus:outline-none transition-all text-zinc-900",
                        btcError ? "border-red-500 focus:border-red-600 ring-1 ring-red-500/20" : "border-zinc-100 focus:border-red-500"
                      )}
                    />
                  </div>
                  {btcError && (
                    <div className="flex items-center gap-2 text-red-600 text-[11px] font-bold animate-in fade-in slide-in-from-top-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {btcError}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="ln-address" className="text-sm font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    Lightning Address
                    <span className="text-[10px] font-normal text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded uppercase tracking-wider">Instant Payouts</span>
                  </label>
                  <div className="relative">
                    <Zap className={cn(
                      "absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors",
                      lnError ? "text-red-500" : "text-zinc-400"
                    )} />
                    <input
                      id="ln-address"
                      name="ln-address"
                      type="text"
                      placeholder="user@getalby.com"
                      value={lightningAddress}
                      onChange={(e) => {
                        setLightningAddress(e.target.value);
                        if (lnError) setLnError(null);
                      }}
                      className={cn(
                        "w-full bg-zinc-50 border rounded-xl py-3.5 pl-12 pr-4 focus:outline-none transition-all text-zinc-900",
                        lnError ? "border-red-500 focus:border-red-600 ring-1 ring-red-500/20" : "border-zinc-100 focus:border-red-500"
                      )}
                    />
                  </div>
                  {lnError && (
                    <div className="flex items-center gap-2 text-red-600 text-[11px] font-bold animate-in fade-in slide-in-from-top-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {lnError}
                    </div>
                  )}
                  <p className="text-[10px] text-zinc-400 italic">Lightning addresses look like emails and allow for instant, low-fee payouts.</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-xs text-zinc-400">
                      Payment information is only required when you are ready to collect a payout. 
                      New accounts are pre-filled with the platform's default address—please update it to your own before requesting a payout.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!auth.currentUser?.uid) return;
                        setSaving(true);
                        try {
                          await updateDoc(doc(db, 'affiliateProfiles', auth.currentUser.uid), {
                            btcWalletAddress: ''
                          });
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
                <div className="space-y-2 pt-4 border-t border-zinc-100">
                  <label htmlFor="sharing-domain" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Sharing Domain</label>
                  <input
                    id="sharing-domain"
                    name="sharing-domain"
                    type="text"
                    placeholder="yourdomain.com"
                    value={userData?.sharingDomain || ''}
                    onChange={(e) => setUserData({...userData, sharingDomain: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                  />
                  <p className="text-xs text-zinc-400">If you have a custom domain connected, enter it here to use it for social sharing instead of the default link.</p>
                </div>
                {isFranchise && (
                  <div className="space-y-2 pt-4 border-t border-zinc-100">
                    <label htmlFor="custom-price" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Business-in-a-Box Price ($)</label>
                    <input
                      id="custom-price"
                      name="custom-price"
                      type="number"
                      min="5"
                      placeholder="Enter price (minimum $5)"
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 px-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    />
                    <p className="text-xs text-zinc-400">Set your own price for the Business-in-a-Box. Minimum is $5.</p>
                  </div>
                )}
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
                        <a href="https://app.base44.com/register?ref=1IICOEA8015IEESB" target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 hover:underline">Get Key</a>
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
                        <a href="https://replit.com/stripe-checkout-by-price/core_1mo_20usd_monthly_feb_26?coupon=AGENT4973A1AF708C9" target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 hover:underline">Get Key</a>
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
          {activeTab === 'integrations' && isAdmin && (
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
              <h3 className="text-xl font-bold border-b border-zinc-100 pb-4 text-zinc-900">Integrations</h3>
              
              <div className="p-6 rounded-2xl bg-zinc-50 border border-zinc-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-xl shadow-sm">
                      <Newspaper className="w-6 h-6 text-orange-500" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900">Blogger</h4>
                      <p className="text-xs text-zinc-500">Connect to publish automated posts.</p>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        const response = await fetch('/auth/blogger');
                        const data = await response.json();
                        const newWindow = window.open(data.url, 'BloggerAuth', 'width=600,height=800');
                        
                        window.addEventListener('message', function handler(event) {
                          if (event.data.type === 'OAUTH_AUTH_SUCCESS') {
                            window.removeEventListener('message', handler);
                            if (newWindow) newWindow.close();
                            alert('Blogger connected successfully!');
                          }
                        });
                      } catch (err) {
                        console.error('Failed to initiate Blogger OAuth:', err);
                        alert('Failed to initiate Blogger connection.');
                      }
                    }}
                    className="px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    Connect Blogger
                  </button>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-zinc-50 border border-zinc-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-xl shadow-sm">
                      <Newspaper className="w-6 h-6 text-orange-500" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900">Blogger</h4>
                      <p className="text-xs text-zinc-500">Connect to publish automated posts.</p>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        const response = await fetch('/auth/blogger');
                        const data = await response.json();
                        const newWindow = window.open(data.url, 'BloggerAuth', 'width=600,height=800');
                        
                        window.addEventListener('message', function handler(event) {
                          if (event.data.type === 'OAUTH_AUTH_SUCCESS') {
                            window.removeEventListener('message', handler);
                            if (newWindow) newWindow.close();
                            alert('Blogger connected successfully!');
                          }
                        });
                      } catch (err) {
                        console.error('Failed to initiate Blogger OAuth:', err);
                        alert('Failed to initiate Blogger connection.');
                      }
                    }}
                    className="px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    Connect Blogger
                  </button>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-zinc-50 border border-zinc-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-xl shadow-sm">
                      <MailPlus className="w-6 h-6 text-orange-500" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900">AWeber</h4>
                      <p className="text-xs text-zinc-500">Connect your account to sync leads.</p>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        const response = await fetch('/auth/aweber');
                        const data = await response.json();
                        const newWindow = window.open(data.url, 'AWeberAuth', 'width=600,height=800');
                        
                        window.addEventListener('message', function handler(event) {
                          if (event.data.type === 'OAUTH_AUTH_SUCCESS') {
                            window.removeEventListener('message', handler);
                            if (newWindow) newWindow.close();
                            alert('AWeber connected successfully!');
                          }
                        });
                      } catch (err) {
                        console.error('Failed to initiate AWeber OAuth:', err);
                        alert('Failed to initiate AWeber connection.');
                      }
                    }}
                    className="px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    Connect AWeber
                  </button>
                </div>
              </div>
              <div className="mt-8 pt-8 border-t border-zinc-100">
                <h3 className="text-lg font-bold text-zinc-900 mb-4">Broadcast Email</h3>
                <div className="space-y-4">
                  <input
                    type="text"
                    id="broadcast-subject"
                    placeholder="Subject"
                    className="w-full px-4 py-3 rounded-lg border border-zinc-200 focus:outline-none focus:border-red-500"
                    onChange={(e) => (document.getElementById('broadcast-subject') as HTMLInputElement).value = e.target.value}
                  />
                  <textarea
                    id="broadcast-html"
                    placeholder="HTML Content"
                    className="w-full px-4 py-3 rounded-lg border border-zinc-200 focus:outline-none focus:border-red-500"
                    rows={5}
                    onChange={(e) => (document.getElementById('broadcast-html') as HTMLTextAreaElement).value = e.target.value}
                  />
                  <button
                    onClick={async () => {
                      const subject = (document.getElementById('broadcast-subject') as HTMLInputElement).value;
                      const html = (document.getElementById('broadcast-html') as HTMLTextAreaElement).value;
                      const adminEmail = "{ADMIN_EMAIL_PLACEHOLDER}"; // This needs to be the actual admin email, which is available in Settings context somehow?
                      
                      try {
                        const response = await fetch('/api/admin/broadcast', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ subject, html, adminEmail: auth.currentUser?.email })
                        });
                        if (response.ok) {
                          alert('Broadcast sent!');
                        } else {
                          alert('Failed to send broadcast');
                        }
                      } catch (err) {
                        console.error('Broadcast failed:', err);
                        alert('Broadcast failed');
                      }
                    }}
                    className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Send Broadcast
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
