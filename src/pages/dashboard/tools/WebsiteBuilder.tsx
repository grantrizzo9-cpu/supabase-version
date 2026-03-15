import { useState, useEffect } from 'react';
import { generateWebsiteContent } from '../../../services/gemini';
import { db, auth } from '../../../firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc, query, onSnapshot, orderBy, deleteDoc, updateDoc, limit } from 'firebase/firestore';
import { Sparkles, Loader2, Globe, Layout, CheckCircle2, Trash2, ExternalLink, Rocket, Clock, Palette } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import WebsiteRenderer from '../../../components/WebsiteRenderer';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { THEMES } from '../../../constants/themes';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const KEYWORDS = [
  "AI Website Builder",
  "Passive Income",
  "Affiliate Marketing",
  "Automated Content",
  "Work From Home",
  "Financial Freedom",
  "Digital Marketing",
  "No-Code Tools",
  "Side Hustle",
  "AI Marketing",
  "Online Business",
  "Scalable Systems"
];

export default function WebsiteBuilder() {
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [affiliateLink, setAffiliateLink] = useState('');
  const [domainName, setDomainName] = useState('RizzoAI');
  const [selectedThemeId, setSelectedThemeId] = useState(THEMES[0].id);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [websites, setWebsites] = useState<any[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchDefaultLink = async () => {
      if (auth.currentUser) {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists() && userDoc.data().defaultAffiliateLink) {
          setAffiliateLink(userDoc.data().defaultAffiliateLink);
        }
      }
    };
    fetchDefaultLink();

    if (auth.currentUser) {
      const q = query(
        collection(db, 'users', auth.currentUser.uid, 'websites'),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setWebsites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => unsubscribe();
    }
  }, []);

  const toggleKeyword = (keyword: string) => {
    setSelectedKeywords(prev => 
      prev.includes(keyword) 
        ? prev.filter(k => k !== keyword)
        : [...prev, keyword]
    );
  };

  const handleBuild = async () => {
    if (selectedKeywords.length === 0) {
      setError("Please select at least one keyword to make your site unique.");
      return;
    }
    if (!auth.currentUser) {
      setError("You must be logged in to build a website.");
      return;
    }
    setLoading(true);
    setSuccess(false);
    setError(null);
    setGeneratedContent(null);
    try {
      const content = await generateWebsiteContent(selectedKeywords);
      
      // Save to user's websites
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'websites'), {
        niche: `RizzoAI - ${selectedKeywords.join(', ')}`,
        affiliateLink: affiliateLink || '',
        domainName: domainName || 'RizzoAI',
        themeId: selectedThemeId,
        contentJson: content || '{}',
        status: 'Saved',
        createdAt: serverTimestamp()
      });

      setGeneratedContent(content);
      setSuccess(true);
      setSelectedKeywords([]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while building the website.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (siteId: string) => {
    if (!auth.currentUser) return;
    
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'websites', siteId));
      setDeletingId(null);
    } catch (err: any) {
      console.error("Error deleting website:", err);
      setError(err.message || "Failed to delete website.");
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (siteId: string, currentStatus: string) => {
    if (!auth.currentUser) return;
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

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-10 px-4">
      <section className="max-w-2xl mx-auto space-y-10">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-red-500/10 rounded-3xl flex items-center justify-center mx-auto text-red-600">
            <Globe className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-bold text-zinc-900">1-Click RizzoAI Site Builder</h2>
          <p className="text-zinc-500">Select keywords to generate a unique website promoting the RizzoAI Affiliate Program. Our AI will tailor the content to your selection.</p>
        </div>

        <div className="space-y-8">
          <div className="space-y-4">
            <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Select Keywords (Pick 2-4 for best results)</label>
            <div className="flex flex-wrap gap-2">
              {KEYWORDS.map((keyword) => (
                <button
                  key={keyword}
                  onClick={() => toggleKeyword(keyword)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm font-medium transition-all border",
                    selectedKeywords.includes(keyword)
                      ? "bg-red-600 text-white border-red-600 shadow-lg shadow-red-600/20"
                      : "bg-white text-zinc-600 border-zinc-100 hover:border-red-500/30"
                  )}
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Your Affiliate Link</label>
              <input
                type="text"
                placeholder="https://rizzoai.com/?ref=yourid"
                value={affiliateLink}
                onChange={(e) => setAffiliateLink(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Website Name / Domain</label>
              <input
                type="text"
                placeholder="RizzoAI"
                value={domainName}
                onChange={(e) => setDomainName(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Color Theme
              </label>
              <select
                value={selectedThemeId}
                onChange={(e) => setSelectedThemeId(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900 appearance-none"
              >
                {THEMES.map(theme => (
                  <option key={theme.id} value={theme.id}>{theme.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleBuild}
            disabled={loading}
            className="w-full py-5 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
            Build My Website
          </button>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}

          {success && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center gap-4 text-red-600"
            >
              <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
              <div>
                <p className="font-bold">Website Generated Successfully!</p>
                <p className="text-sm opacity-80">It has been added to your collection below.</p>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* Generated Websites List */}
      <section className="space-y-8 pt-10 border-t border-zinc-100">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold text-zinc-900">Your Generated Websites</h3>
          <span className="px-3 py-1 bg-zinc-100 text-zinc-500 text-xs font-bold rounded-full">
            {websites.length} Sites
          </span>
        </div>

        {websites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {websites.map((site) => (
                <motion.div
                  key={site.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="group bg-white border border-zinc-100 rounded-3xl overflow-hidden hover:shadow-xl hover:border-red-500/20 transition-all relative"
                >
                  {/* Delete Button - Top Corner */}
                  <div className="absolute top-3 right-3 z-30">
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
                      <button 
                        onClick={() => setDeletingId(site.id)}
                        className="p-2 text-red-600 bg-white/90 backdrop-blur-sm hover:bg-red-50 rounded-full transition-all border border-red-100 shadow-md"
                        title="Delete Website"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Thumbnail Preview */}
                  <div className="aspect-video bg-zinc-50 relative overflow-hidden border-b border-zinc-100">
                    <div className="absolute inset-0 scale-[0.25] origin-top-left pointer-events-none opacity-40 group-hover:opacity-100 transition-opacity">
                      <WebsiteRenderer 
                        contentJson={site.contentJson} 
                        affiliateLink={site.affiliateLink} 
                        themeId={site.themeId}
                        websiteId={site.id}
                        ownerId={auth.currentUser?.uid}
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <Link to={`/preview/${auth.currentUser?.uid}/${site.id}`} className="text-white text-xs font-bold flex items-center gap-1 hover:underline">
                        <ExternalLink className="w-3 h-3" /> Full Preview
                      </Link>
                    </div>
                    {site.status === 'Live' && (
                      <div className="absolute top-4 left-4 px-2 py-1 bg-green-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-md shadow-lg flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        Live
                      </div>
                    )}
                  </div>

                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-zinc-900 truncate max-w-[200px]">{site.niche}</h4>
                        <p className="text-xs text-zinc-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {site.createdAt ? format(site.createdAt.toDate(), 'MMM d, yyyy') : 'Recently'}
                        </p>
                      </div>
                    </div>

                    {site.status === 'Live' && (
                      <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase mb-1">Live URL</p>
                        <a 
                          href={`${window.location.origin}/site/${auth.currentUser?.uid}/${site.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-red-600 font-medium truncate block hover:underline"
                        >
                          {window.location.origin}/site/{auth.currentUser?.uid}/{site.id}
                        </a>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => handlePublish(site.id, site.status)}
                        className={cn(
                          "flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm transition-all",
                          site.status === 'Live' 
                            ? "bg-zinc-100 text-zinc-600 hover:bg-zinc-200" 
                            : "bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-500/20"
                        )}
                      >
                        <Rocket className="w-4 h-4" />
                        {site.status === 'Live' ? 'Unpublish' : 'Publish Site'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="text-center py-20 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200">
            <Layout className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
            <p className="text-zinc-400 font-medium">No websites generated yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}


