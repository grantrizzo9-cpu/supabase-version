import { Globe, ExternalLink, Info, CheckCircle2, ArrowRight, Settings, ShieldCheck, Server, HelpCircle, Loader2, Rocket, Trash2, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { User } from 'firebase/auth';

import { BASE_URL } from '../../constants';

interface DomainManagementProps {
  user: User;
}

export default function DomainManagement({ user }: DomainManagementProps) {
  const [activeTab, setActiveTab] = useState<'buy' | 'connect'>('buy');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<string | null>(null);
  const [domainToConnect, setDomainToConnect] = useState('karrotsai.com');
  const [websites, setWebsites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [loadingWebsites, setLoadingWebsites] = useState(true);
  const [configStatus, setConfigStatus] = useState<{hasFirebase: boolean, projectId?: string, provider: string} | null>(null);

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
        if (sites.length > 0) {
          setSelectedSiteId(sites[0].id);
        }
      } catch (error) {
        console.error('Error fetching websites:', error);
      } finally {
        setLoadingWebsites(false);
      }
    };

    fetchWebsites();
  }, [user]);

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
          userId: user.uid,
          siteId: selectedSiteId
        })
      });
      const data = await response.json();

      if (data.success) {
        setVerificationResult('Success! Your domain is now connected to our Firebase Hosting network. SSL will be provisioned automatically.');
      } else {
        setVerificationResult(`Error: ${data.error || 'Failed to connect domain'}. Please check your plan limits.`);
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
    window.open('https://namesilo.com/?rid=ec52968bv', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          Domain & Hosting Setup
        </h1>
        <p className="text-zinc-500 text-lg">
          Get your custom domain and connect it to your free Rizzo AI hosting.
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
                  Buy your domain on Namecheap
                </h2>
                <p className="text-zinc-600 text-lg leading-relaxed">
                  To launch your website, you need a custom domain name (like <code className="bg-white px-2 py-1 rounded-md border border-blue-200 text-blue-700">yourbusiness.com</code>). 
                  We highly recommend Namecheap because they are reliable and include free privacy protection.
                </p>
                
                <div className="space-y-4 pt-4">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-500" /> How to get yours:
                  </h3>
                  <ol className="list-decimal list-inside space-y-3 text-zinc-600 ml-2">
                    <li>Click the button below to go to Namecheap.</li>
                    <li>Search for the name you want (e.g., "MyCoolAIApp.com").</li>
                    <li>Add it to your cart and create a free account.</li>
                    <li>Complete the checkout process.</li>
                  </ol>
                </div>

                <div className="pt-6">
                  <a
                    href="https://namecheap.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all group shadow-lg shadow-blue-600/20 hover:shadow-blue-600/40"
                  >
                    Search for a Domain on Namecheap 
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
                <p className="text-zinc-500">Link your new Namecheap domain to our servers.</p>
              </div>
            </div>

            <div className="space-y-8">
              {/* Step 1 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">1</div>
                <div className="space-y-3 pt-1">
                  <h3 className="text-lg font-bold text-zinc-900">Log into Namecheap & Find DNS Settings</h3>
                  <p className="text-zinc-600">
                    Go back to Namecheap, log into your account, and go to the <strong>Domain List</strong>. 
                    Click the "Manage" button next to your new domain, then click on the "Advanced DNS" tab.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-6">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center font-bold">2</div>
                <div className="space-y-3 pt-1 w-full">
                  <h3 className="text-lg font-bold text-zinc-900">Delete Old Records & Add New Ones</h3>
                  <p className="text-zinc-600">
                    Delete any existing "A" records or "CNAME" records that NameSilo put there by default. 
                    Then, add these two exact records to point your domain to our free hosting servers:
                  </p>
                  
                  <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-zinc-100/50 border-b border-zinc-200">
                        <tr>
                          <th className="px-6 py-3 font-bold text-zinc-700">Type</th>
                          <th className="px-6 py-3 font-bold text-zinc-700">Hostname / Name</th>
                          <th className="px-6 py-3 font-bold text-zinc-700">Value / Target / IP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 font-mono">
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">A</td>
                          <td className="px-6 py-4 text-zinc-900">@ <span className="text-xs text-zinc-400 font-sans ml-1">(or leave blank)</span></td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">199.36.158.100</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">A</td>
                          <td className="px-6 py-4 text-zinc-900">@ <span className="text-xs text-zinc-400 font-sans ml-1">(or leave blank)</span></td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">151.101.1.195</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">CNAME</td>
                          <td className="px-6 py-4 text-zinc-900">www</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">E8oackSzYpV2K5lKEw0t.firebaseapp.com</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">MX</td>
                          <td className="px-6 py-4 text-zinc-900">@</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">smtp.google.com (Priority 1)</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">CNAME</td>
                          <td className="px-6 py-4 text-zinc-900">60947450</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">sendgrid.net.</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">CNAME</td>
                          <td className="px-6 py-4 text-zinc-900">em8889</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">u60947450.wl201.sendgrid.net.</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">CNAME</td>
                          <td className="px-6 py-4 text-zinc-900">s1._domainkey</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">s1.domainkey.u60947450.wl201.sendgrid.net.</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">CNAME</td>
                          <td className="px-6 py-4 text-zinc-900">s2._domainkey</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">s2.domainkey.u60947450.wl201.sendgrid.net.</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">CNAME</td>
                          <td className="px-6 py-4 text-zinc-900">url1660</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">sendgrid.net.</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">TXT</td>
                          <td className="px-6 py-4 text-zinc-900">@</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">hosting-site=gen-lang-client-0406469660</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">TXT</td>
                          <td className="px-6 py-4 text-zinc-900">@</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">google-site-verification=KItVU2TxnE5Vwc-PLE-9IwzSmc0OBh_5Q9dMLtIbQ6M</td>
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-red-600 font-bold">TXT</td>
                          <td className="px-6 py-4 text-zinc-900">_dmarc</td>
                          <td className="px-6 py-4 text-zinc-900 bg-white border border-zinc-200 rounded m-2 inline-block select-all">v=DMARC1; p=none;</td>
                        </tr>
                      </tbody>
                    </table>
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
                      <label className="text-xs font-bold text-zinc-400 uppercase">Your Domain Name</label>
                      <input 
                        type="text"
                        placeholder="example.com"
                        value={domainToConnect}
                        onChange={(e) => setDomainToConnect(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-3">
                      <button
                        onClick={() => handleVerify(false)}
                        disabled={verifying}
                        className="w-full px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all disabled:bg-zinc-400 flex items-center justify-center gap-2"
                      >
                        {verifying ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Verifying...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-5 h-5" />
                            Verify DNS Settings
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
                    <div className={`p-4 rounded-xl border ${verificationResult.includes('Success') ? 'bg-green-50 border-green-100 text-green-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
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
          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 flex gap-4 items-start">
            <HelpCircle className="w-6 h-6 text-zinc-400 flex-shrink-0 mt-1" />
            <div>
              <h4 className="font-bold text-zinc-900">Need help?</h4>
              <p className="text-sm text-zinc-600 mt-1">
                If you get stuck adding these records, Namecheap has a great 24/7 live chat support team. Just tell them: 
                <em className="block mt-2 text-zinc-800 bg-white p-2 rounded border border-zinc-200">
                  "I need to point my domain to an external host. Can you help me add two A records pointing to 199.36.158.100 and 151.101.1.195, and a CNAME record for 'www' pointing to {BASE_URL}?"
                </em>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
