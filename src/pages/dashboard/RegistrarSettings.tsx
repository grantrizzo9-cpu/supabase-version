import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { Loader2, Save, RefreshCw, ShieldCheck, Lock, Rocket, AlertCircle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SUPPORT_EMAIL } from '../../constants';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface RegistrarSettingsProps {
  user: User;
  isAdmin: boolean;
}

export default function RegistrarSettings({ user, isAdmin }: RegistrarSettingsProps) {
  const navigate = useNavigate();
  const [settings, setSettings] = useState({
    namecheap_username: '',
    opensrs_username: '',
    namecheap_api_key: '',
    opensrs_api_key: '',
    namesilo_api_key: '',
    namecheap_sandbox: false,
    opensrs_sandbox: false,
    namesilo_sandbox: false,
    cloudflare_api_token: '',
    cloudflare_zone_id: '',
    cloudflare_account_id: '',
    bitcoin_affiliate_link: '',
    coinjar_affiliate_link: '',
    swyftx_affiliate_link: '',
    ledger_affiliate_link: '',
    trezor_affiliate_link: '',
    business_type: '',
    business_overview: '',
    customer_segments: '',
    annual_revenue: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [serverIp, setServerIp] = useState<string | null>(null);

  const fetchIp = async () => {
    setServerIp(null);
    try {
      const response = await fetch('/api/get-my-ip');
      const data = await response.json();
      if (data.publicIp) {
        setServerIp(data.publicIp);
      }
    } catch (err) {
      console.error('Error fetching server IP:', err);
    }
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch(`/api/registrar/settings/${user.uid}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) {
          throw new Error(`Server returned ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        if (data.settings) {
          setSettings(prev => ({ ...prev, ...data.settings }));
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
        setMessage('Failed to load settings. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
    fetchIp();
  }, [user.uid]);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch('/api/registrar/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, settings })
      });
      if (response.ok) {
        setMessage('Settings saved successfully!');
      } else {
        setMessage('Failed to save settings.');
      }
    } catch (err) {
      setMessage('Error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async (registrar: 'namecheap' | 'opensrs' | 'namesilo') => {
    setTesting(registrar);
    setTestResult(null);
    setMessage(null);
    try {
      const token = await user.getIdToken();
      
      // Prepare credentials from current state
      const credentials = {
        apiKey: registrar === 'namecheap' ? settings.namecheap_api_key : registrar === 'opensrs' ? settings.opensrs_api_key : settings.namesilo_api_key,
        username: registrar === 'namecheap' ? settings.namecheap_username : registrar === 'opensrs' ? settings.opensrs_username : undefined,
        sandbox: registrar === 'namecheap' ? settings.namecheap_sandbox : registrar === 'opensrs' ? settings.opensrs_sandbox : settings.namesilo_sandbox
      };

      const response = await fetch('/api/registrar/test', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: user.uid, registrar, credentials })
      });
      const data = await response.json();
      if (data.success) {
        setTestResult({ success: true, message: `Connection to ${registrar} successful!` });
      } else {
        setTestResult({ success: false, message: `Connection to ${registrar} failed: ${data.error}` });
      }
    } catch (err) {
      setTestResult({ success: false, message: `Error testing ${registrar} connection.` });
    } finally {
      setTesting(null);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="p-8 max-w-2xl">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="text-2xl font-bold mb-6">Registrar Settings</h1>
      
      <div className="mb-8 p-6 bg-emerald-50 border border-emerald-200 rounded-2xl shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-emerald-600 rounded-lg">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-sm font-bold text-emerald-900 uppercase tracking-wider">Security & Privacy First</h2>
        </div>
        <div className="space-y-3">
          <p className="text-sm text-emerald-800 leading-relaxed">
            Your security is our top priority. When you enter your API keys here, they are stored securely and used <strong>only</strong> to automate your DNS settings.
          </p>
          <div className="bg-white/50 p-4 rounded-xl border border-emerald-100 space-y-2">
            <p className="text-xs text-emerald-900 font-bold flex items-center gap-2">
              <Lock className="w-3 h-3" /> Admin Privacy Guarantee
            </p>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Even as the platform administrator, I <strong>cannot see your API keys</strong>. They are masked and protected. If you make a mistake or enter the wrong key, I have no way of viewing it. This ensures your registrar account remains 100% private to you.
            </p>
          </div>
          <p className="text-xs text-emerald-700 italic">
            If you ever suspect your account has been compromised, please email us immediately at <a href={`mailto:${SUPPORT_EMAIL}`} className="font-bold underline">{SUPPORT_EMAIL}</a>.
          </p>
        </div>
      </div>

      <div className="mb-8 p-6 bg-zinc-900 text-white rounded-2xl shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-red-600 rounded-lg">
            <Rocket className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-sm font-bold uppercase tracking-widest">How to Upload Your Keys</h2>
        </div>
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold border border-zinc-700">1</div>
            <div>
              <p className="text-sm font-bold mb-1">Generate API Key</p>
              <p className="text-xs text-zinc-400">Log in to your registrar (NameSilo, Namecheap, etc.) and generate an API key in your account settings.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold border border-zinc-700">2</div>
            <div>
              <p className="text-sm font-bold mb-1">Whitelist Server IP</p>
              <p className="text-xs text-zinc-400">Copy the "Your Server IP" shown below and add it to your registrar's IP whitelist. This is required for the connection to work.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold border border-zinc-700">3</div>
            <div>
              <p className="text-sm font-bold mb-1">Paste & Save</p>
              <p className="text-xs text-zinc-400">Paste your keys into the fields below and click "Save Settings". Our system will now handle your DNS automatically!</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-8 p-6 bg-blue-50 border border-blue-200 rounded-2xl shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-blue-600 rounded-lg">
            <Save className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-sm font-bold text-blue-900 uppercase tracking-wider">Domain Registration & API Whitelisting</h2>
        </div>
        <p className="text-sm text-blue-800 mb-4 leading-relaxed">
          We've done the research for you! We recommend <a href="https://www.namesilo.com/?rid=ec52968bv" target="_blank" rel="noopener noreferrer" className="text-blue-900 font-bold hover:underline">NameSilo</a> as the cheapest and most reliable option for registering your domain.
        </p>
        <p className="text-sm text-blue-800 mb-4 leading-relaxed">
          Most registrars (OpenSRS, Namecheap) require you to whitelist your server's IP address to allow API access. <strong>NameSilo usually does not require this.</strong>
          <strong> Without whitelisting this IP (for OpenSRS/Namecheap), your domain connections will fail.</strong>
          <br /><br />
          <em>Tip: If you get an "Access Denied" error when connecting a domain, please whitelist the specific IP address mentioned in that error message.</em>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <div className="text-[10px] text-blue-600 uppercase font-bold mb-1 ml-1 flex items-center justify-between">
              <span>Your Server IP</span>
              <button 
                onClick={fetchIp}
                className="p-1 hover:bg-blue-100 rounded-md transition-colors text-blue-500"
                title="Refresh IP"
              >
                <RefreshCw className={cn("w-3 h-3", !serverIp && "animate-spin")} />
              </button>
            </div>
            <div className="flex items-center gap-2 bg-white border border-blue-200 rounded-xl px-4 py-3 group transition-all hover:border-blue-400">
              {serverIp ? (
                <span className="text-lg font-mono font-bold text-blue-900 select-all tracking-tight">
                  {serverIp}
                </span>
              ) : (
                <div className="flex items-center gap-2 text-blue-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm font-medium italic">Fetching IP...</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button 
              onClick={() => {
                if (serverIp) {
                  navigator.clipboard.writeText(serverIp);
                  alert('IP copied to clipboard!');
                }
              }}
              className="px-3 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
            >
              Copy IP
            </button>
            <div className="text-[10px] text-blue-600 font-medium max-w-[150px]">
              Copy this IP to your registrar's API whitelist settings.
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6 bg-white p-6 border border-zinc-200 rounded-2xl">
        <div className="pb-4 border-b border-zinc-100">
          <h2 className="text-lg font-bold text-zinc-900">Registrar Credentials</h2>
          <p className="text-sm text-zinc-500">Enter your own API keys to manage your domains directly. If left blank, we'll use the platform's default credentials.</p>
          <div className="mt-3 p-3 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Important:</strong> Only fill in the keys for the domain registrar you actually use (e.g., just NameSilo). <strong>Leave all other registrar fields completely blank.</strong> This ensures our system knows exactly which provider to use for your domains.
            </p>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium">Namecheap Username</label>
            <button 
              type="button"
              onClick={() => setSettings({...settings, namecheap_username: ''})}
              className="text-xs text-red-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <input 
            type="text" 
            value={settings.namecheap_username}
            onChange={e => setSettings({...settings, namecheap_username: e.target.value})}
            className="w-full p-2 border rounded"
            placeholder="Your Namecheap Username"
          />
        </div>
        <div>
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium">Namecheap API Key</label>
            <button 
              type="button"
              onClick={() => setSettings({...settings, namecheap_api_key: ''})}
              className="text-xs text-red-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <input 
            type="password" 
            value={settings.namecheap_api_key}
            onChange={e => setSettings({...settings, namecheap_api_key: e.target.value})}
            className="w-full p-2 border rounded"
            placeholder="Your Namecheap API Key"
          />
          <button 
            onClick={() => handleTestConnection('namecheap')}
            disabled={!!testing || !settings.namecheap_api_key}
            className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 disabled:opacity-50"
          >
            {testing === 'namecheap' ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Test Namecheap Connection
          </button>
        </div>
        <div>
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium">OpenSRS Username</label>
            <button 
              type="button"
              onClick={() => setSettings({...settings, opensrs_username: ''})}
              className="text-xs text-red-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <input 
            type="text" 
            value={settings.opensrs_username}
            onChange={e => setSettings({...settings, opensrs_username: e.target.value})}
            className="w-full p-2 border rounded"
            placeholder="Your OpenSRS Reseller Username"
          />
          <p className="text-[10px] text-zinc-500 mt-1">Tip: This is usually your reseller username (e.g. "rizzosai"), not your email address.</p>
        </div>
        <div>
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium">OpenSRS API Key</label>
            <button 
              type="button"
              onClick={() => setSettings({...settings, opensrs_api_key: ''})}
              className="text-xs text-red-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <input 
            type="password" 
            value={settings.opensrs_api_key}
            onChange={e => setSettings({...settings, opensrs_api_key: e.target.value})}
            className="w-full p-2 border rounded"
            placeholder="Your OpenSRS API Key"
          />
          <button 
            onClick={() => handleTestConnection('opensrs')}
            disabled={!!testing || !settings.opensrs_api_key}
            className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 disabled:opacity-50"
          >
            {testing === 'opensrs' ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Test OpenSRS Connection
          </button>
        </div>
        <div>
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium">NameSilo API Key</label>
            <button 
              type="button"
              onClick={() => setSettings({...settings, namesilo_api_key: ''})}
              className="text-xs text-red-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <input 
            type="password" 
            value={settings.namesilo_api_key}
            onChange={e => setSettings({...settings, namesilo_api_key: e.target.value})}
            className="w-full p-2 border rounded"
            placeholder="Your NameSilo API Key"
          />
          <button 
            onClick={() => handleTestConnection('namesilo')}
            disabled={!!testing || !settings.namesilo_api_key}
            className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 disabled:opacity-50"
          >
            {testing === 'namesilo' ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Test NameSilo Connection
          </button>
        </div>

        {isAdmin && (
          <>
            <div className="pt-6 pb-4 border-t border-zinc-100">
              <h2 className="text-lg font-bold text-zinc-900">Admin Hosting Settings (Cloudflare)</h2>
              <p className="text-sm text-zinc-500">These settings control the platform's hosting infrastructure. All customer sites are hosted on this account.</p>
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Cloudflare API Token</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, cloudflare_api_token: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="password" 
                value={settings.cloudflare_api_token}
                onChange={e => setSettings({...settings, cloudflare_api_token: e.target.value})}
                className="w-full p-2 border rounded"
              />
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Cloudflare Zone ID</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, cloudflare_zone_id: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.cloudflare_zone_id}
                onChange={e => setSettings({...settings, cloudflare_zone_id: e.target.value})}
                className="w-full p-2 border rounded"
              />
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Cloudflare Account ID</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, cloudflare_account_id: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.cloudflare_account_id}
                onChange={e => setSettings({...settings, cloudflare_account_id: e.target.value})}
                className="w-full p-2 border rounded"
              />
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Bitcoin Affiliate Link</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, bitcoin_affiliate_link: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.bitcoin_affiliate_link}
                onChange={e => setSettings({...settings, bitcoin_affiliate_link: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="https://www.binance.com/register?ref=YOUR_ID"
              />
              <p className="text-[10px] text-zinc-400 mt-1">This link will be shown to all users on their dashboard and in the guides.</p>
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">CoinJar Affiliate Link</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, coinjar_affiliate_link: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.coinjar_affiliate_link}
                onChange={e => setSettings({...settings, coinjar_affiliate_link: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="https://invite.coinjar.com/EIvL/join?af_referral_uid=YOUR_ID"
              />
              <p className="text-[10px] text-zinc-400 mt-1">This link will be shown in the Crypto Guide for Australian users.</p>
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Swyftx Affiliate Link</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, swyftx_affiliate_link: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.swyftx_affiliate_link}
                onChange={e => setSettings({...settings, swyftx_affiliate_link: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="https://trade.swyftx.com/register/?ref=YOUR_ID"
              />
              <p className="text-[10px] text-zinc-400 mt-1">This link will be shown in the Crypto Guide for Australian users.</p>
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Ledger Affiliate Link</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, ledger_affiliate_link: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.ledger_affiliate_link}
                onChange={e => setSettings({...settings, ledger_affiliate_link: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="https://shop.ledger.com/?referral_id=YOUR_ID"
              />
              <p className="text-[10px] text-zinc-400 mt-1">This link will be shown in the Crypto Guide for hardware wallets.</p>
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">Trezor Affiliate Link</label>
                <button 
                  type="button"
                  onClick={() => setSettings({...settings, trezor_affiliate_link: ''})}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
              <input 
                type="text" 
                value={settings.trezor_affiliate_link}
                onChange={e => setSettings({...settings, trezor_affiliate_link: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="https://trezor.io/?offer_id=YOUR_ID"
              />
              <p className="text-[10px] text-zinc-400 mt-1">This link will be shown in the Crypto Guide for hardware wallets.</p>
            </div>

            <div className="pt-6 pb-4 border-t border-zinc-100">
              <h2 className="text-lg font-bold text-zinc-900">Business Profile</h2>
              <p className="text-sm text-zinc-500">Store your business details for affiliate applications and professional profiles.</p>
            </div>

            <div>
              <label className="block text-sm font-medium">Business Type</label>
              <input 
                type="text" 
                value={settings.business_type}
                onChange={e => setSettings({...settings, business_type: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="e.g. Sole Proprietorship"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Business Overview</label>
              <textarea 
                value={settings.business_overview}
                onChange={e => setSettings({...settings, business_overview: e.target.value})}
                className="w-full p-2 border rounded h-24"
                placeholder="Brief overview of your business..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Customer Segments & Revenue Streams</label>
              <textarea 
                value={settings.customer_segments}
                onChange={e => setSettings({...settings, customer_segments: e.target.value})}
                className="w-full p-2 border rounded h-24"
                placeholder="Customer segments, revenue streams, etc."
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Business Annual Revenue</label>
              <input 
                type="text" 
                value={settings.annual_revenue}
                onChange={e => setSettings({...settings, annual_revenue: e.target.value})}
                className="w-full p-2 border rounded"
                placeholder="e.g. $50,000 - $100,000"
              />
            </div>
          </>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="namecheap_sandbox"
              checked={settings.namecheap_sandbox}
              onChange={e => setSettings({...settings, namecheap_sandbox: e.target.checked})}
              className="w-4 h-4"
            />
            <label htmlFor="namecheap_sandbox" className="text-sm font-medium">Namecheap Sandbox</label>
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="opensrs_sandbox"
              checked={settings.opensrs_sandbox}
              onChange={e => setSettings({...settings, opensrs_sandbox: e.target.checked})}
              className="w-4 h-4"
            />
            <label htmlFor="opensrs_sandbox" className="text-sm font-medium">OpenSRS Sandbox</label>
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="namesilo_sandbox"
              checked={settings.namesilo_sandbox}
              onChange={e => setSettings({...settings, namesilo_sandbox: e.target.checked})}
              className="w-4 h-4"
            />
            <label htmlFor="namesilo_sandbox" className="text-sm font-medium">NameSilo Sandbox</label>
          </div>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2"
        >
          {saving ? <Loader2 className="animate-spin" /> : <Save size={16} />}
          Save Settings
        </button>
        {testResult && (
          <div className={cn(
            "p-4 rounded-xl flex items-center gap-3 text-sm font-bold animate-in fade-in slide-in-from-top-2 duration-300",
            testResult.success ? "bg-green-50 text-green-700 border border-green-100" : "bg-red-50 text-red-700 border border-red-100"
          )}>
            {testResult.success ? <ShieldCheck className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {testResult.message}
          </div>
        )}

        {message && (
          <div className="p-4 bg-blue-50 text-blue-700 border border-blue-100 rounded-xl text-sm font-bold">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
