import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { collection, query, onSnapshot, doc, deleteDoc, updateDoc, serverTimestamp, orderBy, getDoc } from 'firebase/firestore';
import { Globe, Plus, ExternalLink, Trash2, Layout, Link as LinkIcon, X, CheckCircle2, Rocket, Loader2, Download, Search, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import WebsiteRenderer from '../../components/WebsiteRenderer';
import { exportWebsiteToZip } from '../../utils/exportWebsite';

import { BASE_URL, PLAN_QUOTAS, getBasePlan } from '../../constants';

console.log('BASE_URL:', BASE_URL);

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MyWebsites() {
  const navigate = useNavigate();
  const [websites, setWebsites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSite, setSelectedSite] = useState<any | null>(null);
  const [domainInput, setDomainInput] = useState('');
  const [registrar, setRegistrar] = useState('namecheap');
  const [isSavingDomain, setIsSavingDomain] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [domainSuccess, setDomainSuccess] = useState(false);
  const [username, setUsername] = useState<string>('');
  const [referrer, setReferrer] = useState<string>('');
  const [plan, setPlan] = useState<string>('Free');

  useEffect(() => {
    if (!auth.currentUser?.uid) return;

    const fetchUserData = async () => {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser!.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUsername(data.username || '');
        setReferrer(data.referrer || '');
        setPlan(data.plan || 'Free');
      }
    };
    fetchUserData();

    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'websites'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setWebsites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      console.error("Error listening to websites:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!auth.currentUser?.uid) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'websites', id));
      setDeletingId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePublish = async (siteId: string, currentStatus: string) => {
    if (!auth.currentUser?.uid) return;
    const newStatus = currentStatus === 'Live' ? 'Saved' : 'Live';
    
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'websites', siteId), {
        status: newStatus,
        publishedAt: newStatus === 'Live' ? serverTimestamp() : null
      });
    } catch (err) {
      console.error("Error updating website status:", err);
    }
  };

  const handleSaveDomain = async () => {
    if (!auth.currentUser?.uid || !selectedSite || !domainInput) return;
    setIsSavingDomain(true);
    try {
      // 1. Configure DNS via Registrar API (if applicable)
      const dnsResponse = await fetch('/api/domains/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: auth.currentUser.uid, 
          domain: domainInput.toLowerCase().trim(),
          registrar 
        })
      });
      
      // 2. Register the domain mapping in the system (Crucial for rendering)
      const addResponse = await fetch('/api/domains/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: auth.currentUser.uid, 
          siteId: selectedSite.id,
          domain: domainInput.toLowerCase().trim()
        })
      });

      if (!addResponse.ok) {
        const errData = await addResponse.json();
        throw new Error(errData.error || 'Failed to register domain mapping');
      }

      // 3. Save domain to Firestore website document
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'websites', selectedSite.id), {
        customDomain: domainInput.toLowerCase().trim()
      });
      
      setWebsites(websites.map(w => w.id === selectedSite.id ? { ...w, customDomain: domainInput.toLowerCase().trim() } : w));
      setDomainSuccess(true);
      setTimeout(() => {
        setDomainSuccess(false);
        setSelectedSite(null);
        setDomainInput('');
        setVerificationResult(null);
      }, 2000);
    } catch (err) {
      console.error(err);
      alert('Failed to configure domain. Please check your registrar settings or domain name.');
    } finally {
      setIsSavingDomain(false);
    }
  };

  const verifyDomain = async () => {
    if (!domainInput) return;
    setIsVerifying(true);
    setVerificationResult(null);
    try {
      const response = await fetch('/api/dns/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: domainInput.toLowerCase().trim() })
      });
      const data = await response.json();
      setVerificationResult(data);
    } catch (err) {
      console.error('Verification failed:', err);
      alert('Failed to verify DNS. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const openDomainModal = (site: any) => {
    setSelectedSite(site);
    setDomainInput(site.customDomain || '');
    setDomainSuccess(false);
  };

  if (loading) return <div className="animate-pulse h-64 bg-zinc-100 rounded-3xl" />;

  return (
    <div className="space-y-10">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            My Websites
          </h1>
          <p className="text-zinc-500">Manage and deploy your AI-generated affiliate sites.</p>
        </div>
        <Link 
          to={websites.length >= PLAN_QUOTAS[getBasePlan(plan)].websites ? "#" : "/dashboard/ai-content/website"}
          onClick={(e) => {
            if (websites.length >= PLAN_QUOTAS[getBasePlan(plan)].websites) {
              e.preventDefault();
              alert('You have reached your website limit for your current plan. Please upgrade to create more.');
            }
          }}
          className={cn(
            "flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all",
            websites.length >= PLAN_QUOTAS[getBasePlan(plan)].websites && "opacity-50 cursor-not-allowed"
          )}
        >
          <Plus className="w-5 h-5" /> Build New Site
        </Link>
      </section>

      {websites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {websites.map((site) => (
            <div key={site.id} className="group p-6 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all shadow-sm relative">
              {/* Delete Button - Top Corner */}
              <div className="absolute top-4 right-4 z-30">
                {deletingId === site.id ? (
                  <div className="flex items-center gap-2 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl shadow-xl border border-red-100 animate-in zoom-in duration-200">
                    <button 
                      onClick={() => setDeletingId(null)}
                      className="px-3 py-1.5 text-[10px] font-bold text-zinc-500 hover:text-zinc-700 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => handleDelete(site.id)}
                      className="px-3 py-1.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all shadow-lg shadow-red-600/20"
                    >
                      Confirm
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      to={`/dashboard/ai-content/website?edit=${site.id}`}
                      className="p-2 text-zinc-600 bg-white/90 backdrop-blur-sm hover:bg-zinc-50 rounded-full transition-all border border-zinc-100 shadow-md"
                      title="Edit Website"
                    >
                      <Layout className="w-4 h-4" />
                    </Link>
                    <button 
                      onClick={() => setDeletingId(site.id)}
                      className="p-2 text-red-600 bg-white/90 backdrop-blur-sm hover:bg-red-50 rounded-full transition-all border border-red-100 shadow-md"
                      title="Delete Website"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="aspect-video bg-zinc-50 rounded-2xl mb-6 overflow-hidden relative border border-zinc-100 group-hover:border-red-500/20 transition-colors">
                <div className="absolute top-0 left-0 w-[400%] h-[400%] origin-top-left pointer-events-none" style={{ transform: 'scale(0.25)' }}>
                  <WebsiteRenderer 
                    contentJson={site.contentJson || '{}'} 
                    affiliateLink={site.affiliateLink || '#'} 
                    domainName={site.domainName}
                    websiteId={site.id}
                    ownerId={auth.currentUser?.uid}
                    username={username}
                    referrer={referrer}
                  />
                </div>
              </div>
              <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold truncate text-zinc-900">{site.niche}</h3>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[8px] font-bold uppercase tracking-wider border border-blue-100">
                        <ShieldCheck className="w-2.5 h-2.5" /> Secure Hosting
                      </span>
                      <span className={cn(
                        "px-2 py-1 rounded-md text-[10px] font-bold border uppercase tracking-tighter",
                        site.status === 'Live' ? "bg-red-500/10 text-red-600 border-red-500/20" : "bg-zinc-100 text-zinc-500 border-zinc-200"
                      )}>
                        {site.status}
                      </span>
                    </div>
                  </div>
                <p className="text-xs text-zinc-500">Created on {site.createdAt ? format(site.createdAt.toDate(), 'MMM d, yyyy') : 'N/A'}</p>
                
                {site.status === 'Live' && (
                  <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase mb-1">Live URL</p>
                    <a 
                      href={username ? `https://${BASE_URL}/${username}` : `https://${BASE_URL}/site/${auth.currentUser?.uid}/${site.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-red-600 font-medium truncate block hover:underline"
                    >
                      {BASE_URL}/{username || `${auth.currentUser?.uid}/${site.id}`}
                    </a>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-4">
                  <button
                    onClick={() => handlePublish(site.id, site.status)}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all",
                      site.status === 'Live' 
                        ? "bg-zinc-100 text-zinc-600 hover:bg-zinc-200" 
                        : "bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-500/20"
                    )}
                  >
                    <Rocket className="w-4 h-4" />
                    {site.status === 'Live' ? 'Unpublish' : 'Publish'}
                  </button>
                  <Link 
                    to={`/preview/${auth.currentUser?.uid}/${site.id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-zinc-50 text-zinc-900 text-sm font-bold rounded-lg hover:bg-zinc-100 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" /> Preview
                  </Link>
                </div>
                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => openDomainModal(site)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-bold rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    <LinkIcon className="w-4 h-4" /> Domain
                  </button>
                  <button
                    onClick={() => exportWebsiteToZip(site)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-bold rounded-lg hover:bg-zinc-200 transition-colors"
                  >
                    <Download className="w-4 h-4" /> Export
                  </button>
                </div>
                <div className="pt-2">
                  <Link 
                    to={`/dashboard/search-console/${auth.currentUser?.uid}/${site.id}`}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-zinc-50 text-zinc-900 text-sm font-bold rounded-lg hover:bg-zinc-100 transition-colors"
                  >
                    <Search className="w-4 h-4" /> Search Console
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-20 text-center space-y-6 bg-zinc-50 border border-zinc-100 rounded-3xl">
          <Globe className="w-16 h-16 text-zinc-200 mx-auto" />
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-zinc-900">No websites yet</h3>
            <p className="text-zinc-500 max-w-sm mx-auto">Use our 1-click builder to launch your first affiliate website in seconds.</p>
          </div>
          <Link 
            to="/dashboard/ai-content/website"
            className="inline-flex items-center gap-2 px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
          >
            Launch Builder
          </Link>
        </div>
      )}

      {selectedSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-100 flex-shrink-0 flex items-center justify-between">
              <h3 className="text-xl font-bold text-zinc-900">Connect Custom Domain</h3>
              <button 
                onClick={() => setSelectedSite(null)}
                className="p-2 text-zinc-400 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-900">Domain Name</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    placeholder="e.g., mywebsite.com"
                    className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                  />
                  <button
                    onClick={verifyDomain}
                    disabled={isVerifying || !domainInput}
                    className="px-4 py-3 bg-zinc-100 text-zinc-900 text-sm font-bold rounded-xl hover:bg-zinc-200 transition-all disabled:opacity-50"
                  >
                    {isVerifying ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify'}
                  </button>
                </div>
                {verificationResult && (
                  <div className="mt-2 p-3 bg-zinc-50 rounded-xl border border-zinc-200 text-xs space-y-1">
                    <p className="font-bold">Verification Results:</p>
                    <p className={verificationResult.aRecordValid ? "text-emerald-600" : "text-red-600"}>
                      A Record: {verificationResult.aRecordValid ? 'Valid' : 'Invalid'}
                    </p>
                    <p className={verificationResult.cnameRecordValid ? "text-emerald-600" : "text-red-600"}>
                      CNAME Record: {verificationResult.cnameRecordValid ? 'Valid' : 'Invalid'}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-900">Registrar</label>
                <select
                  value={registrar}
                  onChange={(e) => setRegistrar(e.target.value)}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                >
                  <option value="namecheap">Namecheap</option>
                  <option value="opensrs">OpenSRS</option>
                </select>
              </div>

              <div className="p-5 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-4">
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-zinc-900">DNS Configuration</h4>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Add these records to your domain registrar (GoDaddy, Namecheap, etc.) to point your domain to our servers.
                  </p>
                </div>
                
                <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
                  <table className="w-full text-left text-[10px]">
                    <thead className="bg-zinc-50 border-b border-zinc-200">
                      <tr>
                        <th className="px-2 py-1.5 font-bold text-zinc-500 uppercase">Type</th>
                        <th className="px-2 py-1.5 font-bold text-zinc-500 uppercase">Name</th>
                        <th className="px-2 py-1.5 font-bold text-zinc-500 uppercase">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 font-mono">
                      {[
                        { type: 'A', name: '@', value: '34.170.109.5' },
                        { type: 'CNAME', name: 'www', value: 'ghs.googlehosted.com' }
                      ].map((record, i) => (
                        <tr key={i}>
                          <td className="px-2 py-1.5 text-red-600 font-bold">{record.type}</td>
                          <td className="px-2 py-1.5 text-zinc-900">{record.name}</td>
                          <td className="px-2 py-1.5 text-zinc-900 break-all select-all">{record.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                <p className="text-[10px] text-zinc-400 italic">
                  * Propagation can take up to 48 hours but usually happens in minutes.
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-zinc-100 bg-zinc-50 flex-shrink-0 flex justify-end gap-3">
              <button
                onClick={() => setSelectedSite(null)}
                className="px-6 py-3 text-sm font-bold text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveDomain}
                disabled={isSavingDomain || !domainInput}
                className="flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white text-sm font-bold rounded-xl hover:bg-zinc-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingDomain ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : domainSuccess ? (
                  <><CheckCircle2 className="w-5 h-5" /> Saved</>
                ) : (
                  'Save Domain'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
