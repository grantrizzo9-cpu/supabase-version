import { Globe, ExternalLink, Info, CheckCircle2, ArrowRight, Settings, ShieldCheck, Server, HelpCircle, Loader2, Rocket, Trash2, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { User } from 'firebase/auth';
import DNSInstructions from '../../components/DNSInstructions';
import { useSearchParams } from 'react-router-dom';

import { BASE_URL } from '../../constants';

interface DomainManagementProps {
  user: User;
}

export default function DomainManagement({ user }: DomainManagementProps) {
  const [activeTab, setActiveTab] = useState<'buy' | 'connect'>('buy');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<string | null>(null);
  const [domainToConnect, setDomainToConnect] = useState('rizzosai.com');
  const [registrar, setRegistrar] = useState<'namecheap' | 'opensrs'>('namecheap');
  const [websites, setWebsites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [loadingWebsites, setLoadingWebsites] = useState(true);
  const [configStatus, setConfigStatus] = useState<{hasFirebase: boolean, projectId?: string, provider: string} | null>(null);
  const [dnsInstructions, setDnsInstructions] = useState<any>(null);
  const [searchParams] = useSearchParams();
  const siteIdFromUrl = searchParams.get('siteId');

  const handleAutoConnect = async () => {
    if (!domainToConnect || !selectedSiteId || !registrar) {
      setVerificationResult('Please fill in all fields (Domain, Website, Registrar).');
      return;
    }

    setVerifying(true);
    setVerificationResult(null);
    try {
      const response = await fetch('/api/domains/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user?.uid,
          domain: domainToConnect,
          registrar: registrar
        })
      });
      const data = await response.json();

      if (data.success) {
        setVerificationResult(`Success! Your domain ${domainToConnect} is being configured via ${registrar}.`);
      } else {
        setVerificationResult(`Error: ${data.error || 'Failed to configure domain'}.`);
      }
    } catch (err) {
      console.error('Error configuring domain:', err);
      setVerificationResult('Error configuring domain. Please check your network connection.');
    } finally {
      setVerifying(false);
    }
  };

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
          `Success! Your domain ${domainToConnect} has been provisioned. ` +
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
    <div className="space-y-10 max-w-5xl mx-auto">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          Domain & Hosting Setup
        </h1>
        <p className="text-zinc-500 text-lg">
          Get your custom domain and connect it to your hosting.
        </p>
        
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
      </section>

      {/* Tabs */}
      <div className="flex space-x-2 bg-zinc-100/50 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('buy')}
          className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'buy'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
          }`}
        >
          1. Get a Domain
        </button>
        <button
          onClick={() => setActiveTab('connect')}
          className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all ${
            activeTab === 'connect'
              ? 'bg-white text-red-600 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50'
          }`}
        >
          2. Connect to Hosting
        </button>
      </div>

      {activeTab === 'buy' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-3xl p-8 lg:p-10">
            <div className="flex flex-col lg:flex-row gap-8 items-start">
              <div className="flex-1 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" /> Recommended Partner
                </div>
                <h2 className="text-3xl font-bold text-zinc-900">
                  Buy your domain on NameSilo
                </h2>
                <p className="text-zinc-600 text-lg leading-relaxed">
                  To launch your website, you need a custom domain name (like <code className="bg-white px-2 py-1 rounded-md border border-blue-200 text-blue-700">yourbusiness.com</code>). 
                  We recommend NameSilo for their reliability and great pricing.
                </p>
                
                <div className="space-y-4 pt-4">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-500" /> How to get yours:
                  </h3>
                  <ol className="list-decimal list-inside space-y-3 text-zinc-600 ml-2">
                    <li>Click the button below to go to NameSilo.</li>
                    <li>Search for the name you want (e.g., "MyCoolAIApp.com").</li>
                    <li>Add it to your cart and create a free account.</li>
                    <li>Complete the checkout process.</li>
                  </ol>
                </div>

                <div className="pt-6">
                  <a
                    href="https://www.namesilo.com/?rid=ec52968bv"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all group shadow-lg shadow-blue-600/20 hover:shadow-blue-600/40"
                  >
                    Search for a Domain on NameSilo 
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </a>
                  <p className="text-xs text-zinc-400 mt-3">
                    *Opens securely in a new tab. Once you buy your domain, come back here for Step 2!
                  </p>
                </div>
              </div>
              
              <div className="hidden lg:block w-1/3">
                <div className="bg-white p-6 rounded-2xl shadow-xl shadow-blue-900/5 border border-blue-100 transform rotate-2">
                  <div className="space-y-4">
                    <div className="h-4 w-1/3 bg-zinc-100 rounded-full"></div>
                    <div className="h-10 w-full bg-blue-50 rounded-lg border border-blue-100 flex items-center px-4">
                      <span className="text-blue-400">Search domains...</span>
                    </div>
                    <div className="h-10 w-full bg-blue-600 rounded-lg"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'connect' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 lg:p-10 shadow-sm">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center text-red-600">
                <Server className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-zinc-900">Connect to your Free Hosting</h2>
                <p className="text-zinc-500">Link your new domain to our servers.</p>
              </div>
            </div>

            <div className="space-y-8">
              {/* Step 1 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">1</div>
                <div className="space-y-3 pt-1">
                  <h3 className="text-lg font-bold text-zinc-900">Log into your Registrar & Find DNS Settings</h3>
                  <p className="text-zinc-600">
                    Log into your domain registrar account (where you bought your domain), and go to the <strong>Domain List</strong>. 
                    Click the "Manage" button next to your domain, then find the "DNS" or "Advanced DNS" settings.
                  </p>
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
                  
                  <DNSInstructions instructions={dnsInstructions} />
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
                      <label className="text-xs font-bold text-zinc-400 uppercase">Your Domain Name</label>
                      <input 
                        type="text"
                        placeholder="example.com"
                        value={domainToConnect}
                        onChange={(e) => setDomainToConnect(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                      />
                    </div>
                    
                    <p className="text-xs text-zinc-400">
                      Note: You must own a domain name for this to work. If you haven't bought one yet, go to the "1. Get a Domain" tab.
                    </p>

                    <div className="flex flex-col gap-3">
                      <button
                        onClick={handleAutoConnect}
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
                            Connect Domain Automatically
                          </>
                        )}
                      </button>

                      <button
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
                              let errorMsg = `DNS not found yet. We checked ${domainToConnect} (A), www.${domainToConnect} (CNAME), _acme-challenge.${domainToConnect} (CNAME), and ${domainToConnect} (TXT). `;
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
                            Check DNS Propagation
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleVerify(false)}
                        disabled={verifying}
                        className="w-full px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all disabled:bg-zinc-400 flex items-center justify-center gap-2"
                      >
                        {verifying ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Deploying...
                          </>
                        ) : (
                          <>
                            <Rocket className="w-5 h-5" />
                            Deploy Website
                          </>
                        )}
                      </button>

                      {verificationResult && !verificationResult.includes('Success') && (
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => handleVerify(true)}
                            disabled={verifying}
                            className="w-full px-6 py-3 bg-white border border-zinc-200 text-zinc-600 font-bold rounded-xl hover:bg-zinc-50 transition-all flex items-center justify-center gap-2"
                          >
                            <Rocket className="w-5 h-5" />
                            Force Connect Anyway
                          </button>
                          
                          <button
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
                    "I need to point my domain to an external host. Can you help me add an A record pointing to {dnsInstructions?.aRecords?.[0] || '35.219.200.203'}, a TXT record for '{dnsInstructions?.txtRecord || 'fah-claim=023-02-44689643-9db8-4bbf-b6ed-c1f539c8972d'}', a CNAME record for '{dnsInstructions?.acmeCname || '_acme-challenge_67w7b3voeym4z3gv'}' pointing to '{dnsInstructions?.acmeTarget || '9ed19d2f-c9e5-4dbd-8a96-5e1ce1139fdd.10.authorize.certificatemanager.goog.'}', and a CNAME record for 'www' pointing to {dnsInstructions?.cname || 'rizzoai--gen-lang-client-0406469660.us-east4.hosted.app'}?"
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
                    Example: <code className="text-zinc-600">rizzosai.com</code> → <code className="text-zinc-600">35.219.200.203</code>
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
                    Example: <code className="text-zinc-600">www</code> → <code className="text-zinc-600">hosted.app</code>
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
    </div>
  );
}
