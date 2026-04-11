import { Globe, ExternalLink, Info, CheckCircle2, ArrowRight, Settings, ShieldCheck, Server, HelpCircle, Loader2, Rocket, Trash2, ChevronDown, Zap, Search, ArrowLeft, RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { User } from 'firebase/auth';
import DNSInstructions from '../../components/DNSInstructions';
import DNSUpdateForm from '../../components/DNSUpdateForm';
import DomainConnector from '../../components/DomainConnector';
import PricingContent from '../../components/PricingContent';
import { useSearchParams, useNavigate } from 'react-router-dom';
import HostingAssistant from '../../components/HostingAssistant';

import { BASE_URL } from '../../constants';

interface DomainManagementProps {
  user: User;
}

export default function DomainManagement({ user }: DomainManagementProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'buy' | 'connect' | 'simple'>('simple');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<string | null>(null);
  const [serverIp, setServerIp] = useState<string | null>(null);

  useEffect(() => {
    const fetchIp = async () => {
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
    fetchIp();
  }, []);
  const [domainToConnect, setDomainToConnect] = useState('rizzosai.com');
  const [registrar, setRegistrar] = useState<'namecheap' | 'opensrs' | 'namesilo'>('namecheap');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [contactInfo, setContactInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    country: 'US'
  });
  const [showContactForm, setShowContactForm] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<any>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [websites, setWebsites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [loadingWebsites, setLoadingWebsites] = useState(true);
  const [configStatus, setConfigStatus] = useState<{hasFirebase: boolean, projectId?: string, provider: string} | null>(null);
  const [dnsInstructions, setDnsInstructions] = useState<any>(null);
  const [registrarSettings, setRegistrarSettings] = useState<any>(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [userReferrer, setUserReferrer] = useState<string>('');
  const [searchParams] = useSearchParams();
  const siteIdFromUrl = searchParams.get('siteId');

  useEffect(() => {
    const fetchSettings = async () => {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await fetch(`/api/registrar/settings/${user.uid}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setRegistrarSettings(data);
      } catch (err) {
        console.error('Error fetching registrar settings:', err);
      }
    };
    fetchSettings();
  }, [user]);

  const handleSearch = async () => {
    if (!searchQuery) return;
    setSearching(true);
    try {
      const response = await fetch('/api/domains/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: searchQuery, registrar: 'namesilo' })
      });
      const data = await response.json();
      if (data.success) {
        // Parse NameSilo XML response (simplified for now)
        // In a real app, you'd use a proper XML parser
        const isAvailable = data.result.includes('<code>210</code>') || data.result.includes('<available>yes</available>');
        const price = 12.99; // Default price if not found in XML
        setSearchResults([{
          domain: searchQuery,
          available: isAvailable,
          price: price + 5 // Markup
        }]);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedDomain || !contactInfo.email) return;
    setPurchasing(true);
    try {
      const response = await fetch('/api/domains/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          domain: selectedDomain.domain, 
          registrar: 'namesilo',
          contactInfo 
        })
      });
      const data = await response.json();
      if (data.success) {
        alert('Domain purchased successfully! It will appear in your dashboard shortly.');
        setShowContactForm(false);
        setSelectedDomain(null);
      } else {
        alert('Purchase failed: ' + data.error);
      }
    } catch (err) {
      console.error('Purchase error:', err);
      alert('An error occurred during purchase.');
    } finally {
      setPurchasing(false);
    }
  };

  const handleAutoConnect = async () => {
    if (!domainToConnect || !selectedSiteId || !registrar) {
      setVerificationResult('Please fill in all fields (Domain, Website, Registrar).');
      return;
    }

    // Check if website is deployed first
    const site = websites.find(s => s.id === selectedSiteId);
    if (!site) {
      setVerificationResult('Please select a valid website.');
      return;
    }

    setVerifying(true);
    setVerificationResult(null);
    try {
      // Ensure the domain is added to our system first to generate instructions
      const addRes = await fetch('/api/domains/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          domain: domainToConnect,
          siteId: selectedSiteId,
          userId: user?.uid
        })
      });
      const addData = await addRes.json();
      if (!addData.success) {
        throw new Error(addData.error || 'Failed to initialize domain configuration');
      }

      const token = await user.getIdToken();
      const response = await fetch('/api/domains/configure', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          userId: user?.uid,
          domain: domainToConnect,
          registrar: registrar
        })
      });
      
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        if (data.success) {
          setVerificationResult(`Success! Your domain ${domainToConnect} is being configured via ${registrar}.`);
        } else {
          setVerificationResult(`Error: ${data.error || 'Failed to configure domain'}.`);
        }
      } else {
        const text = await response.text();
        console.error('Non-JSON response from server:', text);
        setVerificationResult('The server returned an unexpected response. This usually means the API is temporarily unavailable or there is a configuration issue. Please try again in a few minutes.');
      }
    } catch (err) {
      console.error('Error configuring domain:', err);
      setVerificationResult('Error configuring domain. Please check your network connection.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCloudflareSetup = async () => {
    if (!domainToConnect) {
      setVerificationResult('Please enter a domain name.');
      return;
    }
    setVerifying(true);
    setVerificationResult(null);
    try {
      const response = await fetch('/api/domains/cloudflare/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.uid, domain: domainToConnect })
      });
      const data = await response.json();
      if (data.success) {
        setVerificationResult('Success! Cloudflare DNS records have been updated.');
      } else {
        setVerificationResult('Error: ' + (data.error || 'Failed to setup Cloudflare DNS'));
      }
    } catch (err) {
      console.error('Cloudflare setup error:', err);
      setVerificationResult('An error occurred during Cloudflare setup.');
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setUserReferrer(userDoc.data().referrer || '');
        }
      } catch (err) {
        console.error('Error fetching user data:', err);
      }
    };
    fetchUserData();
  }, [user]);

  useEffect(() => {
    const fetchServerIp = async () => {
      try {
        const response = await fetch('/api/server-ip');
        const data = await response.json();
        if (data.ip) setServerIp(data.ip);
      } catch (err) {
        console.error('Error fetching server IP:', err);
      }
    };
    fetchServerIp();
  }, []);

  useEffect(() => {
    const fetchWebsites = async () => {
      if (!user) return;
      try {
        const websitesRef = collection(db, 'users', user.uid, 'websites');
        const q = query(websitesRef, where('status', '==', 'Live'));
        const querySnapshot = await getDocs(q);
        const sites = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setWebsites(sites);
        
        if (siteIdFromUrl && sites.some(s => s.id === siteIdFromUrl)) {
          setSelectedSiteId(siteIdFromUrl);
        } else if (sites.length > 0) {
          setSelectedSiteId(sites[0].id);
        }
      } catch (error) {
        console.error('Error fetching websites:', error);
      } finally {
        setLoadingWebsites(false);
      }
    };

    fetchWebsites();
  }, [user, siteIdFromUrl]);

  useEffect(() => {
    const checkConfig = async () => {
      try {
        const res = await fetch('/api/domains/config-status');
        const data = await res.json();
        setConfigStatus(data);
      } catch (err) {
        console.error('Failed to check config status:', err);
      }
    };
    checkConfig();
  }, []);

  const handleVerify = async (force = false) => {
    if (!domainToConnect) {
      setVerificationResult('Please enter a domain name.');
      return;
    }
    if (!selectedSiteId) {
      setVerificationResult('Please select a website to connect.');
      return;
    }

    setVerifying(true);
    setVerificationResult(null);
    try {
      // 1. Check DNS propagation (unless forced)
      if (!force) {
        const dnsResponse = await fetch('/api/dns/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain: domainToConnect })
        });
        const dnsData = await dnsResponse.json();
        
        if (!dnsData.aRecordValid && !dnsData.cnameRecordValid) {
          setVerificationResult(
            `DNS not found yet. We checked ${domainToConnect} (A) and www.${domainToConnect} (CNAME). ` +
            `Found A records: [${dnsData.foundARecords?.join(', ') || 'none'}]. ` +
            `If you just updated them, try the "Force Connect" button below.`
          );
          setVerifying(false); // Stop here so they can see the force button
          return;
        }
      }

      // 2. Add to Firebase Hosting
      const response = await fetch('/api/domains/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          domain: domainToConnect,
          siteId: selectedSiteId,
          userId: user?.uid // Assuming user object is available
        })
      });
      const data = await response.json();

      if (data.success) {
        setDnsInstructions(data.instructions);
        setVerificationResult(
          `Success! Your domain ${domainToConnect} has been provisioned on Rizzo's AI Secure Hosting. ` +
          `Please update your DNS records as shown below.`
        );
      } else {
        setVerificationResult(`Error: ${data.error || 'Failed to provision domain'}.`);
      }
    } catch (err) {
      console.error('Error connecting domain:', err);
      setVerificationResult('Error connecting domain. Please check your network connection.');
    } finally {
      setVerifying(false);
    }
  };

  const handleDisconnect = async () => {
    if (!domainToConnect) {
      setVerificationResult('Please enter a domain name to disconnect.');
      return;
    }
    setVerifying(true);
    setVerificationResult(null);
    try {
      const response = await fetch(`/api/domains/remove/${domainToConnect}`, {
        method: 'DELETE',
      });
      const data = await response.json();
        if (data.success) {
          setVerificationResult(`Success! ${domainToConnect} has been disconnected from your hosting.`);
        } else {
          setVerificationResult(`Error: ${data.error || 'Failed to remove domain'}.`);
        }
    } catch (err) {
      setVerificationResult('Error disconnecting domain. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  // Cloaked affiliate link function
  const handleAffiliateClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    // This hides the ugly affiliate link from the user's status bar when hovering
    window.open('https://www.namesilo.com/?rid=ec52968bv', '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      {/* Help Modal */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 space-y-6 relative">
            <button 
              onClick={() => setIsHelpModalOpen(false)}
              className="absolute right-6 top-6 p-2 hover:bg-zinc-100 rounded-full transition-colors"
            >
              <Trash2 className="w-5 h-5 text-zinc-400 rotate-45" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                <HelpCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-zinc-900">Domain Setup Guide</h2>
                <p className="text-zinc-500">How to automate your DNS settings.</p>
              </div>
            </div>

            <div className="space-y-8">
              <section className="space-y-4">
                <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">1</div>
                  Get Your API Keys
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                    <p className="font-bold text-sm mb-2">Namecheap</p>
                    <ul className="text-xs text-zinc-500 space-y-1 list-disc list-inside">
                      <li>Log in to Namecheap</li>
                      <li>Profile &gt; Tools &gt; Namecheap API</li>
                      <li>Enable API Access</li>
                      <li>Copy your API Key</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                    <p className="font-bold text-sm mb-2">OpenSRS</p>
                    <ul className="text-xs text-zinc-500 space-y-1 list-disc list-inside">
                      <li>Log in to OpenSRS Reseller Control Panel</li>
                      <li>Account Settings &gt; API Settings</li>
                      <li>Copy your API Key (Private Key)</li>
                      <li>Whitelist the IP shown below</li>
                    </ul>
                  </div>
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">2</div>
                  Whitelist Our Server IP
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Registrars require you to whitelist the IP address that will be calling their API. 
                  <strong>Note:</strong> If the "Connect Automatically" button fails with an "Access Denied" error, 
                  please whitelist the specific IP address mentioned in that error message.
                </p>
                <div className="flex items-center justify-between bg-blue-50 p-4 rounded-xl border border-blue-100">
                  <code className="text-sm font-mono font-bold text-blue-900">{serverIp || 'Fetching...'}</code>
                  <button 
                    onClick={() => {
                      if (serverIp) {
                        navigator.clipboard.writeText(serverIp);
                        alert('IP Address copied!');
                      }
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    Copy IP
                  </button>
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">3</div>
                  Save Keys & Connect
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Go to your <button onClick={() => navigate('/dashboard/registrar-settings')} className="text-blue-600 font-bold underline">Registrar Settings</button> and paste your keys. 
                  Then return here, select your website, and click <strong>"Connect Domain Automatically"</strong>.
                </p>
              </section>
            </div>

            <button 
              onClick={() => setIsHelpModalOpen(false)}
              className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all"
            >
              Got it, thanks!
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4 max-w-5xl mx-auto pb-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold mb-0.5 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            Rizzo's AI Domain & Hosting Setup
          </h1>
          <p className="text-zinc-500 text-sm lg:text-base">
            Connect your custom domain or use a free subdomain on our secure infrastructure.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsAssistantOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-lg hover:bg-zinc-800 transition-all"
          >
            <HelpCircle className="w-4 h-4" /> Hosting Assistant
          </button>
          <button 
            onClick={() => setIsHelpModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-all"
          >
            <Info className="w-4 h-4" /> Setup Guide
          </button>
        </div>
      </section>

      {/* Subdomain Alert */}
      <div className="bg-blue-600 text-white p-6 rounded-3xl shadow-xl shadow-blue-600/20 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/10 rounded-2xl">
            <Zap className="w-6 h-6 text-blue-200" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Don't want to buy a domain?</h3>
            <p className="text-blue-100 text-sm">Use a free subdomain and skip the IP whitelisting and DNS setup entirely!</p>
          </div>
        </div>
        <button 
          onClick={() => navigate('/dashboard/my-websites')}
          className="px-6 py-3 bg-white text-blue-600 font-bold rounded-xl hover:bg-blue-50 transition-all whitespace-nowrap"
        >
          Use Subdomain Instead
        </button>
      </div>
        
        {configStatus && (
          <div className="mt-4 flex gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${configStatus.hasFirebase ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
              <div className={`w-2 h-2 rounded-full ${configStatus.hasFirebase ? 'bg-green-500' : 'bg-red-500'}`} />
              Hosting Provider: {configStatus.hasFirebase ? 'Firebase' : 'Not Configured'}
            </div>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${configStatus.hasFirebase ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
              <div className={`w-2 h-2 rounded-full ${configStatus.hasFirebase ? 'bg-green-500' : 'bg-red-500'}`} />
              Project ID: {configStatus.projectId || 'Not Set'}
            </div>
          </div>
        )}

      {/* Tabs */}
      <div className="flex space-x-1 bg-zinc-100/50 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('simple')}
          className={`px-4 py-2 rounded-lg font-medium text-xs transition-all ${
            activeTab === 'simple'
              ? 'bg-white text-green-600 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
          }`}
        >
          1. Simple Setup (Recommended)
        </button>
        <button
          onClick={() => setActiveTab('buy')}
          className={`px-4 py-2 rounded-lg font-medium text-xs transition-all ${
            activeTab === 'buy'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
          }`}
        >
          2. Buy a Domain
        </button>
        <button
          onClick={() => setActiveTab('connect')}
          className={`px-4 py-2 rounded-lg font-medium text-xs transition-all ${
            activeTab === 'connect'
              ? 'bg-white text-red-600 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
          }`}
        >
          3. Advanced Connection
        </button>
      </div>

      {activeTab === 'simple' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div 
            onClick={() => {
              console.log('Banner clicked');
              setActiveTab('connect');
            }}
            className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-2xl p-6 lg:p-8 cursor-pointer hover:border-green-200 transition-colors"
          >
            <div className="flex flex-col lg:flex-row gap-8 items-start">
              <div className="flex-1 space-y-6">
                <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-bold uppercase tracking-wider">
                  <Zap className="w-3 h-3" /> Easiest Option
                </div>
                <h2 className="text-2xl font-bold text-zinc-900">
                  Automated Cloudflare Connection
                </h2>
                <p className="text-zinc-600 text-sm leading-relaxed">
                  Don't want to deal with complex DNS records? Use our managed Cloudflare bridge. 
                  You only need to add <strong>one</strong> record to your domain, and we handle the rest—including SSL, security, and global speed optimization.
                </p>

                <div className="bg-white/80 backdrop-blur-sm border border-green-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-bold text-zinc-900 text-sm">How to Connect Your Domain:</h3>
                  <ol className="text-sm text-zinc-600 leading-relaxed list-decimal list-inside space-y-2">
                    <li>Select your website from the dropdown below.</li>
                    <li>Enter your domain name in the "Your Domain Name" field.</li>
                    <li>Click <strong>"Connect Domain Automatically"</strong> to generate your unique DNS records.</li>
                    <li>Add these records to your DNS provider (e.g., Cloudflare).</li>
                    <li>Click <strong>"Verify"</strong> to finalize the connection.</li>
                  </ol>
                </div>

                  <div className="flex flex-wrap gap-4">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloudflareSetup();
                      }}
                      disabled={verifying}
                      className="px-6 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-all shadow-lg shadow-green-600/20 flex items-center gap-2 disabled:opacity-50"
                    >
                      {verifying ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />}
                      One-Click Cloudflare Setup
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open('https://developers.cloudflare.com/dns/manage-dns-records/how-to/managing-dns-records/', '_blank');
                      }}
                      className="px-6 py-3 bg-white border border-green-200 text-green-700 font-bold rounded-xl hover:bg-green-50 transition-all"
                    >
                      View Setup Guide
                    </button>
                  </div>
              </div>
              
              <div className="w-full lg:w-1/3 space-y-4">
                <div className="bg-white p-6 rounded-2xl border border-green-100 shadow-sm">
                  <h4 className="font-bold text-zinc-900 text-sm mb-4">Why use Cloudflare?</h4>
                  <ul className="space-y-3">
                    {[
                      { title: 'One-Click SSL', desc: 'Automatic HTTPS for your domain.' },
                      { title: 'DDoS Protection', desc: 'Keep your site safe from attacks.' },
                      { title: 'Global CDN', desc: 'Your site loads instantly everywhere.' },
                      { title: 'Simple DNS', desc: 'No more messing with 5+ records.' }
                    ].map((item, i) => (
                      <li key={i} className="flex gap-3">
                        <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-zinc-900">{item.title}</p>
                          <p className="text-[10px] text-zinc-500">{item.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <DomainConnector />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'buy' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto">
              <Search className="w-8 h-8 text-red-600" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-zinc-900">Find Your Perfect Domain</h3>
              <p className="text-zinc-500 max-w-md mx-auto">
                Search for a new domain name and register it instantly with your preferred registrar.
              </p>
            </div>
            
            <div className="max-w-lg mx-auto flex gap-2">
              <input 
                type="text"
                placeholder="yourdomain.com"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-white border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
              />
              <button 
                onClick={handleSearch}
                disabled={searching}
                className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </div>

            {searchResults.length > 0 && (
              <div className="max-w-lg mx-auto mt-8 space-y-4">
                {searchResults.map((result, idx) => (
                  <div key={idx} className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between">
                    <div className="text-left">
                      <div className="font-bold text-zinc-900">{result.domain}</div>
                      <div className={`text-sm ${result.available ? 'text-green-600' : 'text-red-600'}`}>
                        {result.available ? 'Available' : 'Unavailable'}
                      </div>
                    </div>
                    {result.available && (
                      <div className="flex items-center gap-4">
                        <div className="text-lg font-bold text-zinc-900">${result.price.toFixed(2)}</div>
                        <button 
                          onClick={() => {
                            setSelectedDomain(result);
                            setShowContactForm(true);
                          }}
                          className="bg-zinc-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-zinc-800 transition-colors"
                        >
                          Select
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {showContactForm && (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 space-y-6">
              <h3 className="text-xl font-bold text-zinc-900">Registrant Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <input 
                  type="text" placeholder="First Name"
                  value={contactInfo.firstName}
                  onChange={(e) => setContactInfo({...contactInfo, firstName: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                />
                <input 
                  type="text" placeholder="Last Name"
                  value={contactInfo.lastName}
                  onChange={(e) => setContactInfo({...contactInfo, lastName: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                />
                <input 
                  type="email" placeholder="Email Address"
                  value={contactInfo.email}
                  onChange={(e) => setContactInfo({...contactInfo, email: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                />
                <input 
                  type="text" placeholder="Phone Number"
                  value={contactInfo.phone}
                  onChange={(e) => setContactInfo({...contactInfo, phone: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                />
                <input 
                  type="text" placeholder="Address"
                  value={contactInfo.address}
                  onChange={(e) => setContactInfo({...contactInfo, address: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors col-span-2"
                />
                <input 
                  type="text" placeholder="City"
                  value={contactInfo.city}
                  onChange={(e) => setContactInfo({...contactInfo, city: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                />
                <input 
                  type="text" placeholder="State"
                  value={contactInfo.state}
                  onChange={(e) => setContactInfo({...contactInfo, state: e.target.value})}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>
              <button 
                onClick={handlePurchase}
                disabled={purchasing}
                className="w-full bg-red-600 text-white py-4 rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {purchasing ? 'Processing...' : `Complete Purchase - $${selectedDomain?.price.toFixed(2)}`}
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-6">
            <a href="https://www.namesilo.com/?rid=ec52968bv" target="_blank" rel="noopener noreferrer" className="bg-white border border-zinc-200 rounded-2xl p-6 hover:border-red-500 transition-all group">
              <div className="space-y-4">
                <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center group-hover:bg-red-50 transition-colors">
                  <ExternalLink className="w-6 h-6 text-zinc-600 group-hover:text-red-600" />
                </div>
                <div>
                  <h4 className="font-bold text-zinc-900">NameSilo</h4>
                  <p className="text-sm text-zinc-500">Great prices & free privacy</p>
                </div>
              </div>
            </a>
            <a href="https://www.namecheap.com" target="_blank" rel="noopener noreferrer" className="bg-white border border-zinc-200 rounded-2xl p-6 hover:border-red-500 transition-all group">
              <div className="space-y-4">
                <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center group-hover:bg-red-50 transition-colors">
                  <ExternalLink className="w-6 h-6 text-zinc-600 group-hover:text-red-600" />
                </div>
                <div>
                  <h4 className="font-bold text-zinc-900">Namecheap</h4>
                  <p className="text-sm text-zinc-500">Popular & reliable choice</p>
                </div>
              </div>
            </a>
            <a href="https://www.google.com/domains" target="_blank" rel="noopener noreferrer" className="bg-white border border-zinc-200 rounded-2xl p-6 hover:border-red-500 transition-all group">
              <div className="space-y-4">
                <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center group-hover:bg-red-50 transition-colors">
                  <ExternalLink className="w-6 h-6 text-zinc-600 group-hover:text-red-600" />
                </div>
                <div>
                  <h4 className="font-bold text-zinc-900">Google Domains</h4>
                  <p className="text-sm text-zinc-500">Simple & integrated</p>
                </div>
              </div>
            </a>
          </div>
        </div>
      )}

      {activeTab === 'connect' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 lg:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center text-red-600">
                <Server className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Connect to your Free Hosting</h2>
                <p className="text-sm text-zinc-500">Link your new domain to our servers.</p>
              </div>
            </div>

            <div className="space-y-8">
              {/* Step 1 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">1</div>
                <div className="space-y-3 pt-1 w-full">
                  <h3 className="text-lg font-bold text-zinc-900">Log into your Registrar & Find DNS Settings</h3>
                  <p className="text-zinc-600">
                    Log into your domain registrar account (where you bought your domain), and go to the <strong>Domain List</strong>. 
                    Click the "Manage" button next to your domain, then find the "DNS" or "Advanced DNS" settings.
                  </p>
                  
                  {serverIp && (
                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-blue-700">
                          <ShieldCheck className="w-4 h-4" />
                          <span className="text-sm font-bold uppercase tracking-wider">Registrar API Whitelisting</span>
                        </div>
                        <button 
                          onClick={() => navigate('/dashboard/registrar-settings')}
                          className="text-[10px] font-bold text-blue-600 hover:text-blue-700 underline flex items-center gap-1"
                        >
                          <Settings className="w-3 h-3" /> Edit API Keys
                        </button>
                      </div>
                      <p className="text-xs text-blue-600 leading-relaxed">
                        If you are using <strong>Namecheap</strong> or <strong>OpenSRS</strong> API, you must whitelist our server's IP address in your registrar's security settings to allow automatic connection. <strong>NameSilo</strong> usually does not require this.
                      </p>
                      <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-blue-200">
                        <code className="text-sm font-mono font-bold text-blue-900">{serverIp}</code>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(serverIp);
                            alert('IP Address copied to clipboard!');
                          }}
                          className="text-[10px] font-bold text-blue-600 hover:text-blue-700 uppercase"
                        >
                          Copy IP
                        </button>
                      </div>

                      <div className="bg-white/50 p-4 rounded-xl border border-blue-100 space-y-3">
                        <h4 className="text-xs font-bold text-blue-900 flex items-center gap-2">
                          <Info className="w-3 h-3" /> How to Whitelist & Get API Keys:
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <p className="text-[10px] font-bold text-blue-800">Namecheap:</p>
                            <ol className="text-[10px] text-blue-700 list-decimal list-inside space-y-1">
                              <li>Go to Profile &gt; Tools &gt; Namecheap API.</li>
                              <li>Enable API access and copy your Key.</li>
                              <li>Add the IP above to "Whitelisted IPs".</li>
                              <li><a href="https://www.namecheap.com/support/knowledgebase/article.aspx/9739/2203/how-to-whitelist-ip-address-for-api/" target="_blank" className="underline">Full Guide</a></li>
                            </ol>
                          </div>
                          <div className="space-y-2">
                            <p className="text-[10px] font-bold text-blue-800">OpenSRS:</p>
                            <ol className="text-[10px] text-blue-700 list-decimal list-inside space-y-1">
                              <li>Log in to your OpenSRS Reseller Web Interface.</li>
                              <li>Go to Account Settings &gt; API Settings.</li>
                              <li>Add the IP above to the "API IP Whitelist".</li>
                              <li><a href="https://kb.opensrs.com/hc/en-us/articles/204201348-API-IP-whitelisting" target="_blank" className="underline">Full Guide</a></li>
                            </ol>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-blue-100">
                          <p className="text-[10px] text-blue-600 italic">
                            Once whitelisted, go to your <button onClick={() => navigate('/dashboard/registrar-settings')} className="font-bold underline">Registrar Settings</button> to save your keys.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">2</div>
                <div className="space-y-3 pt-1 w-full">
                  <h3 className="text-lg font-bold text-zinc-900">Delete Old Records & Add New Ones</h3>
                  <p className="text-zinc-600">
                    Delete any existing "A" records or "CNAME" records that point to other services. 
                    Then, add these exact records to point your domain to our hosting servers:
                  </p>
                  
                  <DNSInstructions registrar={registrar} instructions={dnsInstructions} />
                  
                  <div className="mt-8">
                    <DNSUpdateForm 
                      onUpdateSuccess={(res) => alert('DNS Updated: ' + JSON.stringify(res))}
                      onUpdateError={(err) => alert('Error: ' + err)}
                    />
                  </div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">3</div>
                <div className="space-y-4 pt-1 w-full">
                  <h3 className="text-lg font-bold text-zinc-900">Select Website & Enter Domain</h3>
                  <p className="text-zinc-600">
                    Choose which website you want to point your domain to, then enter the domain name.
                  </p>
                  
                  <div className="max-w-md space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-400 uppercase">Select Website</label>
                      <div className="relative">
                        <select
                          value={selectedSiteId}
                          onChange={(e) => setSelectedSiteId(e.target.value)}
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors appearance-none"
                          disabled={loadingWebsites}
                        >
                          {loadingWebsites ? (
                            <option>Loading your websites...</option>
                          ) : websites.length === 0 ? (
                            <option>No live websites found</option>
                          ) : (
                            websites.map((site) => (
                              <option key={site.id} value={site.id}>
                                {site.websiteName || site.id}
                              </option>
                            ))
                          )}
                        </select>
                        <ChevronDown className="w-5 h-5 text-zinc-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                      {websites.length === 0 && !loadingWebsites && (
                        <p className="text-xs text-red-500 mt-1">
                          You need to publish a website first before you can connect a domain.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Registrar</label>
                        {registrarSettings && (
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              registrarSettings[`${registrar}_sandbox`] ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
                            }`}>
                              {registrarSettings[`${registrar}_sandbox`] ? 'Sandbox Mode' : 'Production Mode'}
                            </span>
                            <button 
                              onClick={() => {
                                const fetchSettings = async () => {
                                  if (!user) return;
                                  const token = await user.getIdToken();
                                  const res = await fetch(`/api/registrar/settings/${user.uid}`, {
                                    headers: { 'Authorization': `Bearer ${token}` }
                                  });
                                  const data = await res.json();
                                  setRegistrarSettings(data);
                                };
                                fetchSettings();
                              }}
                              className="p-1 hover:bg-zinc-100 rounded-full transition-colors"
                              title="Refresh Settings"
                            >
                              <RefreshCw className="w-3 h-3 text-zinc-400" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="relative">
                        <select
                          value={registrar}
                          onChange={(e) => setRegistrar(e.target.value as 'namecheap' | 'opensrs' | 'namesilo')}
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors appearance-none"
                        >
                          <option value="namecheap">Namecheap</option>
                          <option value="opensrs">OpenSRS</option>
                          <option value="namesilo">NameSilo</option>
                        </select>
                        <ChevronDown className="w-5 h-5 text-zinc-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-400 uppercase">Your Domain Name</label>
                      <input 
                        type="text"
                        placeholder="example.com"
                        value={domainToConnect}
                        onChange={(e) => setDomainToConnect(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                      />
                    </div>
                    
                    <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
                      <p className="text-[10px] text-amber-800 leading-relaxed">
                        <strong>Important:</strong> You must click <strong>"Deploy Website"</strong> below at least once before using "Connect Domain Automatically" to ensure your unique security records are generated.
                      </p>
                    </div>
                    
                    <p className="text-xs text-zinc-400">
                      Note: You must own a domain name for this to work. If you haven't bought one yet, go to the "1. Get a Domain" tab.
                    </p>

                    <div className="flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={() => handleVerify(false)}
                        disabled={verifying}
                        className="w-full px-6 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all disabled:bg-zinc-400 flex items-center justify-center gap-2 shadow-lg"
                      >
                        {verifying ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Deploying...
                          </>
                        ) : (
                          <>
                            <Rocket className="w-5 h-5" />
                            1. Deploy Website (Required First)
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          console.log('Connect button clicked');
                          handleAutoConnect();
                        }}
                        disabled={verifying}
                        className="w-full px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all disabled:bg-zinc-400 flex items-center justify-center gap-2"
                      >
                        {verifying ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Configuring...
                          </>
                        ) : (
                          <>
                            <Rocket className="w-5 h-5" />
                            2. Connect Domain Automatically
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          setVerifying(true);
                          setVerificationResult(null);
                          try {
                            const dnsResponse = await fetch('/api/dns/verify', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ domain: domainToConnect })
                            });
                            const dnsData = await dnsResponse.json();
                            if (dnsData.aRecordValid || dnsData.cnameRecordValid || dnsData.txtRecordValid || dnsData.acmeRecordValid) {
                              setVerificationResult(`DNS records for ${domainToConnect} are propagated correctly!`);
                            } else {
                              let errorMsg = `DNS not found yet. We checked ${domainToConnect} (A), www.${domainToConnect} (CNAME), and ${domainToConnect} (TXT). `;
                              
                              if (dnsData.nameservers?.length > 0) {
                                errorMsg += `Detected Nameservers: [${dnsData.nameservers.join(', ')}]. `;
                              } else {
                                errorMsg += `No nameservers detected. `;
                              }

                              if (dnsData.foundARecords?.length > 0) {
                                errorMsg += `Found A records: [${dnsData.foundARecords.join(', ')}]. `;
                              } else {
                                errorMsg += `No A records found. `;
                              }
                              if (dnsData.foundCnameRecords?.length > 0) {
                                errorMsg += `Found CNAME records for 'www': [${dnsData.foundCnameRecords.join(', ')}]. `;
                              } else {
                                errorMsg += `No CNAME records found for 'www'. `;
                              }
                              if (dnsData.foundAcmeRecords?.length > 0) {
                                errorMsg += `Found CNAME records for '_acme-challenge': [${dnsData.foundAcmeRecords.join(', ')}]. `;
                              } else {
                                errorMsg += `No CNAME records found for '_acme-challenge'. `;
                              }
                              setVerificationResult(errorMsg + "Propagation can take up to 24-48 hours, but usually happens in minutes.");
                            }
                          } catch (err) {
                            setVerificationResult('Error checking DNS. Please try again.');
                          } finally {
                            setVerifying(false);
                          }
                        }}
                        disabled={verifying}
                        className="w-full px-6 py-3 bg-zinc-100 text-zinc-700 font-bold rounded-xl hover:bg-zinc-200 transition-all disabled:bg-zinc-100 flex items-center justify-center gap-2"
                      >
                        {verifying ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Checking...
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-5 h-5" />
                            3. Check DNS Propagation
                          </>
                        )}
                      </button>

                      {verificationResult && !verificationResult.includes('Success') && (
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerify(true)}
                            disabled={verifying}
                            className="w-full px-6 py-3 bg-white border border-zinc-200 text-zinc-600 font-bold rounded-xl hover:bg-zinc-50 transition-all flex items-center justify-center gap-2"
                          >
                            <Rocket className="w-5 h-5" />
                            Force Connect Anyway
                          </button>
                          
                          <button
                            type="button"
                            onClick={handleDisconnect}
                            disabled={verifying}
                            className="w-full px-6 py-3 bg-red-50 border border-red-100 text-red-600 font-bold rounded-xl hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                          >
                            <Trash2 className="w-5 h-5" />
                            Disconnect Domain
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {verificationResult && (
                    <div className={`p-4 rounded-xl border ${(verificationResult.includes('Success') || verificationResult.includes('propagated correctly')) ? 'bg-green-50 border-green-100 text-green-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                      <p className="text-sm font-medium">
                        {verificationResult}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Help Box */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 flex flex-col gap-6">
            <div className="flex gap-4 items-start">
              <HelpCircle className="w-6 h-6 text-zinc-400 flex-shrink-0 mt-1" />
              <div>
                <h4 className="font-bold text-zinc-900">Need help?</h4>
                <p className="text-sm text-zinc-600 mt-1">
                  If you get stuck adding these records, your domain registrar's support team can help. Just tell them: 
                  <em className="block mt-2 text-zinc-800 bg-white p-2 rounded border border-zinc-200">
                    "I need to point my domain to an external host. Can you help me add A records pointing to {dnsInstructions?.aRecords?.join(', ') || '216.239.32.21, 216.239.34.21'}, a TXT record for '{dnsInstructions?.txtRecord || 'fah-claim=...'}', a CNAME record for '{dnsInstructions?.acmeCname || '_acme-challenge...'}' pointing to '{dnsInstructions?.acmeTarget || '...authorize.certificatemanager.goog.'}', and a CNAME record for 'www' pointing to {dnsInstructions?.cname || 'ghs.googlehosted.com'}?"
                  </em>
                </p>
              </div>
            </div>

            <div className="border-t border-zinc-200 pt-6">
              <h4 className="font-bold text-zinc-900 mb-4">DNS Records Explained</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded uppercase">A Record</span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    <strong>The "Address" record.</strong> This points your domain (e.g., <code className="bg-zinc-100 px-1 rounded">rizzosai.com</code>) directly to our server's IP address. It's the most common way to connect a domain.
                  </p>
                  <div className="text-[10px] text-zinc-400 bg-zinc-100/50 p-2 rounded">
                    Example: <code className="text-zinc-600">rizzosai.com</code> → <code className="text-zinc-600">34.170.109.5</code>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-bold rounded uppercase">CNAME Record</span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    <strong>The "Alias" record.</strong> This points a subdomain (like <code className="bg-zinc-100 px-1 rounded">www</code>) to another domain name instead of an IP. We use this to handle your SSL certificate and traffic routing.
                  </p>
                  <div className="text-[10px] text-zinc-400 bg-zinc-100/50 p-2 rounded">
                    Example: <code className="text-zinc-600">www</code> → <code className="text-zinc-600">ghs.googlehosted.com</code>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded uppercase">TXT Record</span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    <strong>The "Text" record.</strong> This is used for domain ownership verification. It doesn't point traffic anywhere; it just proves to Firebase that you own the domain you're trying to connect.
                  </p>
                  <div className="text-[10px] text-zinc-400 bg-zinc-100/50 p-2 rounded">
                    Example: <code className="text-zinc-600">rizzosai.com</code> → <code className="text-zinc-600">fah-claim=...</code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Plan Upgrades */}
      <div className="mt-20 pt-20 border-t border-zinc-100">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-zinc-900 mb-2">Need more power?</h2>
          <p className="text-zinc-500">Upgrade your plan to unlock more websites, AI credits, and advanced hosting features.</p>
        </div>
        <PricingContent forcedReferrer={userReferrer} />
      </div>
    </div>
    <HostingAssistant 
      isOpen={isAssistantOpen} 
      onClose={() => setIsAssistantOpen(false)} 
    />
    </>
  );
}
