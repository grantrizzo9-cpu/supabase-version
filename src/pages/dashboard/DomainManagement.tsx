import { Globe, ExternalLink, Info, CheckCircle2, ArrowRight, Settings, ShieldCheck, Server, HelpCircle, Loader2, Rocket, Trash2, ChevronDown, Zap, Search, ArrowLeft, RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useOutletContext, useSearchParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { User } from 'firebase/auth';
import DNSInstructions from '../../components/DNSInstructions';
import DNSUpdateForm from '../../components/DNSUpdateForm';
import DomainConnector from '../../components/DomainConnector';
import PricingContent from '../../components/PricingContent';
import HostingAssistant from '../../components/HostingAssistant';
import { BASE_URL } from '../../constants';

interface DomainManagementProps {
  user: User;
}

export default function DomainManagement({ user }: DomainManagementProps) {
  const { hasPremiumPackage } = useOutletContext<{ hasPremiumPackage: boolean }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'buy' | 'connect'>('connect');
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
  const [customApiKey, setCustomApiKey] = useState('');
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
        body: JSON.stringify({ 
          domain: searchQuery, 
          registrar: 'namesilo',
          userId: user.uid,
          apiKey: customApiKey || undefined
        })
      });
      const data = await response.json();
      console.log('Domain Check Response:', data);
      if (data.success) {
        // Parse NameSilo XML response (simplified for now)
        // In a real app, you'd use a proper XML parser
        const resultString = data.result || '';
        console.log('Result string:', resultString);
        
        // NameSilo availability codes: 210 = available, 300 = registered
        const isAvailable = resultString.includes('<code>210</code>') || 
                            resultString.includes('<available>yes</available>');
        
        if (!isAvailable) {
          console.warn('Domain appears unavailable:', resultString);
        }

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
    <div className="space-y-4 max-w-5xl mx-auto pb-6">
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
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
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
                  Go to your <button onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsHelpModalOpen(false);
                    navigate('/dashboard/registrar-settings');
                  }} className="text-blue-600 font-bold underline">Registrar Settings</button> and paste your keys. 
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
      {hasPremiumPackage && (
        <div className="flex space-x-1 bg-zinc-100/50 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('buy')}
            className={`px-4 py-2 rounded-lg font-medium text-xs transition-all ${
              activeTab === 'buy'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
            }`}
          >
            1. Buy a Domain
          </button>
          <button
            onClick={() => setActiveTab('connect')}
            className={`px-4 py-2 rounded-lg font-medium text-xs transition-all ${
              activeTab === 'connect'
                ? 'bg-white text-red-600 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
            }`}
          >
            2. Connect Your Domain
          </button>
        </div>
      )}
      {!hasPremiumPackage && (
        <div className="p-6 bg-amber-50 border border-amber-100 rounded-2xl">
          <p className="text-sm text-amber-800">
            Domain connection is only available for the Franchise plan ($999). Please upgrade your plan to connect your own domains.
          </p>
        </div>
      )}

      {/* Simple Setup tab removed as requested */}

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
            
            <div className="max-w-lg mx-auto flex flex-col gap-2">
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

          <div className="grid grid-cols-1 gap-6">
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
                <h2 className="text-xl font-bold text-zinc-900">Connect Your Domain via Cloudflare</h2>
                <p className="text-sm text-zinc-500">Easily link your domain to our servers using Cloudflare.</p>
              </div>
            </div>

            <div className="space-y-8">
              {/* Step 1 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">1</div>
                <div className="space-y-3 pt-1 w-full">
                  <h3 className="text-lg font-bold text-zinc-900">Update Name Servers</h3>
                  <p className="text-zinc-600">
                    To connect your domain via Cloudflare, log into your domain registrar (where you bought your domain) and locate the <strong>Name Server</strong> settings.
                  </p>
                  <div className="bg-zinc-900 text-white p-4 rounded-xl font-mono text-sm space-y-2">
                    <p>NS alberto.ns.cloudflare.com</p>
                    <p>NS ashley.ns.cloudflare.com</p>
                  </div>
                  <p className="text-zinc-600">
                    Replace your current name servers with the two listed above. Save your changes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <HostingAssistant 
        isOpen={isAssistantOpen} 
        onClose={() => setIsAssistantOpen(false)} 
      />
    </div>
  );
}
