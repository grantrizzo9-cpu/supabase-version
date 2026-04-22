import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { generateWebsiteContent, generateText } from '../../../services/aiService';
import { db, auth } from '../../../firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc, query, onSnapshot, orderBy, deleteDoc, updateDoc, setDoc, limit } from 'firebase/firestore';
import { Sparkles, Loader2, Globe, Layout, CheckCircle2, Trash2, ExternalLink, Rocket, Clock, Palette, Download, TrendingUp, Wand2 } from 'lucide-react';
import { GenerateButton } from '../../../components/GenerateButton';
import { motion, AnimatePresence } from 'framer-motion';
import WebsiteRenderer from '../../../components/WebsiteRenderer';
import { format } from 'date-fns';
import { Link, useSearchParams } from 'react-router-dom';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { THEMES } from '../../../constants/themes';
import { PLAN_QUOTAS, PlanType, BASE_URL, getBasePlan } from '../../../constants';
import { trackInteraction } from '../../../services/interactionTracker';
import PricingContent from '../../../components/PricingContent';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const KEYWORDS = [
  "Blog",
  "Portfolio",
  "E-commerce",
  "Landing Page",
  "Corporate",
  "Personal Brand",
  "Event",
  "Restaurant",
  "Real Estate",
  "Education",
  "Health & Fitness",
  "Tech Startup"
];

// Define OperationType and FirestoreErrorInfo interfaces
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function WebsiteBuilder() {
  const [prompt, setPrompt] = useState('');
  const [affiliateLink, setAffiliateLink] = useState('');
  const [domainName, setDomainName] = useState('');
  const [websiteTitle, setWebsiteTitle] = useState('');
  const [websiteDescription, setWebsiteDescription] = useState('');
  const [userPlan, setUserPlan] = useState<PlanType>('Free');
  const [selectedThemeId, setSelectedThemeId] = useState(THEMES[0].id);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [customKeywords, setCustomKeywords] = useState('');
  const [googleMetaTag, setGoogleMetaTag] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldLoading, setFieldLoading] = useState<string | null>(null);
  const [improvingPrompt, setImprovingPrompt] = useState(false);
  const [fetchingTrends, setFetchingTrends] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [websites, setWebsites] = useState<any[]>([]);
  const [totalWebsitesCount, setTotalWebsitesCount] = useState(0);
  const [selectedWebsite, setSelectedWebsite] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('');
  const [referrer, setReferrer] = useState<string>('');
  const topRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  // const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! }); // Moved inside fetchTrends

  useEffect(() => {
    if (editId && websites.length > 0) {
      const site = websites.find(w => w.id === editId);
      if (site) {
        loadWebsite(site);
        // Clear the search param so it doesn't re-load on every render
        setSearchParams({}, { replace: true });
      }
    }
  }, [editId, websites]);

  const generateField = async (field: 'title' | 'description') => {
    setFieldLoading(field);
    try {
      const promptText = field === 'title' 
        ? "Generate a catchy, professional title for a website about: " + prompt
        : "Generate a compelling, SEO-friendly description for a website about: " + prompt;
      
      const content = await generateText(promptText, "You are a creative copywriter.");
      if (field === 'title') setWebsiteTitle(content || '');
      else setWebsiteDescription(content || '');
    } catch (err) {
      setError(`Failed to generate ${field}`);
    } finally {
      setFieldLoading(null);
    }
  };

  const handleImprovePrompt = async () => {
    if (!prompt) return;
    setImprovingPrompt(true);
    await trackInteraction('improve_website_prompt', { prompt });
    try {
      const improvedPrompt = await generateText(`Improve this website description to be more specific, professional, and actionable: "${prompt}"`);
      if (improvedPrompt) {
        setPrompt(improvedPrompt.trim());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setImprovingPrompt(false);
    }
  };

  const fetchTrends = async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      setError("AI service unavailable: Missing API key.");
      return;
    }
    const ai = new GoogleGenAI({ apiKey });
    setFetchingTrends(true);
    setError(null);
    try {
      // Focus on RizzosAI value proposition
      const prompt = `Generate a professional website concept for RizzosAI. 
      The website must highlight:
      1. Our lightning-fast edge hosting servers.
      2. Our cutting-edge AI tools for any business.
      3. Our industry-leading affiliate program.
      4. The importance of our downline management system that helps users reach their first 3 referrals quickly.
      5. Our seamless, secure crypto payment integration.
      6. Our comprehensive Bitcoin guides and educational resources.
      
      Provide a catchy title, a compelling description that emphasizes these points, and 3 relevant keywords.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        },
      });
      
      let cleanText = response.text.trim();
      const trend = JSON.parse(cleanText);
      
      setWebsiteTitle(trend.title);
      setWebsiteDescription(trend.description);
      setCustomKeywords(trend.keywords.join(', '));
      setPrompt(`Create a professional website for RizzosAI: ${trend.title}. ${trend.description}. Make sure to emphasize the fastest servers, best AI tools, best affiliate program, and the downline management system.`);
      
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch website concept.');
    } finally {
      setFetchingTrends(false);
    }
  };

  const handleDownload = async () => {
    if (!auth.currentUser) {
      alert('You must be logged in to download files.');
      return;
    }

    if (!selectedWebsite && websites.length === 0) {
      alert('Please create or select a website first to download its source.');
      return;
    }

    const websiteToDownload = selectedWebsite || websites[0];
    await trackInteraction('download_website', { websiteId: websiteToDownload.id });
    
    try {
      const response = await fetch(`/api/website/export/${auth.currentUser.uid}/${websiteToDownload.id}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to export website (Status: ${response.status})`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${websiteToDownload.title.replace(/\s+/g, '-').toLowerCase()}-source.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      alert(`Failed to download website: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDeployToCloudflare = async () => {
    if (!auth.currentUser) {
      alert('You must be logged in to deploy.');
      return;
    }

    if (!selectedWebsite && websites.length === 0) {
      alert('Please create or select a website first to deploy.');
      return;
    }

    const websiteToDeploy = selectedWebsite || websites[0];
    await trackInteraction('deploy_to_cloudflare', { websiteId: websiteToDeploy.id });
    
    try {
      const response = await fetch('/api/deploy/cloudflare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectName: websiteToDeploy.id })
      });
      const data = await response.json();
      if (data.success) {
        alert('Deployment triggered successfully!');
      } else {
        alert(`Deployment failed: ${data.error}`);
      }
    } catch (err) {
      console.error('Deployment error:', err);
      alert('Deployment failed');
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser?.uid) {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUsername(data.username || '');
          setReferrer(data.referrer || '');
          if (data.defaultAffiliateLink) {
            setAffiliateLink(data.defaultAffiliateLink);
          } else if (data.username) {
            setAffiliateLink(`https://rizzosai.com/?ref=${data.username}`);
          }
          if (data.username) {
            setDomainName(`rizzosai.com/${data.username}`);
          }
          if (data.plan) {
            setUserPlan(data.plan as PlanType);
          }
        }
      }
    };
    fetchUserData();

    if (auth.currentUser?.uid) {
      // Listen for all websites to get the count
      const qAll = query(collection(db, 'users', auth.currentUser.uid, 'websites'));
      const unsubscribeAll = onSnapshot(qAll, (snapshot) => {
        setTotalWebsitesCount(snapshot.size);
      });

      const q = query(
        collection(db, 'users', auth.currentUser.uid, 'websites'),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setWebsites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => {
        unsubscribeAll();
        unsubscribe();
      };
    }
  }, []);

  const testEmail = async () => {
    console.log('Test Email button clicked');
    try {
      const response = await fetch('/api/test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ to: auth.currentUser?.email }),
      });
      console.log('Response status:', response.status);
      if (response.ok) {
        alert('Test email sent successfully!');
      } else {
        const errorText = await response.text();
        console.error('Failed to send test email:', errorText);
        alert('Failed to send test email: ' + errorText);
      }
    } catch (err) {
      console.error('Error sending test email:', err);
      alert('Error sending test email: ' + err);
    }
  };

  const toggleKeyword = (keyword: string) => {
    setSelectedKeywords(prev => 
      prev.includes(keyword) 
        ? prev.filter(k => k !== keyword)
        : [...prev, keyword]
    );
  };

  const loadWebsite = (site: any) => {
    setSelectedWebsite(site);
    setPrompt(site.prompt || '');
    setAffiliateLink(site.affiliateLink || '');
    setDomainName(site.domainName || '');
    setWebsiteTitle(site.websiteTitle || '');
    setWebsiteDescription(site.websiteDescription || '');
    setSelectedThemeId(site.themeId || THEMES[0].id);
    setSelectedKeywords(site.keywords || []);
    setCustomKeywords(site.customKeywords || '');
    setGoogleMetaTag(site.googleMetaTag || '');
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const resetForm = () => {
    setSelectedWebsite(null);
    setPrompt('');
    setAffiliateLink('');
    setDomainName('');
    setWebsiteTitle('');
    setWebsiteDescription('');
    setSelectedThemeId(THEMES[0].id);
    setSelectedKeywords([]);
    setCustomKeywords('');
    setGoogleMetaTag('');
  };

  const handleBuild = async () => {
    if (!prompt.trim()) {
      setError("Please describe the website you want to build.");
      return;
    }
    if (!auth.currentUser?.uid) return;

    // Check plan limits
    const quota = PLAN_QUOTAS[getBasePlan(userPlan)] || PLAN_QUOTAS.Free;
    if (!selectedWebsite && totalWebsitesCount >= quota.websites) {
      setError(`You have reached the limit of ${quota.websites} website(s) for your ${userPlan} plan. Please upgrade to build more.`);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSuccess(false);
    setError(null);
    setGeneratedContent(null);
    await trackInteraction('build_website', { prompt: prompt.trim(), themeId: selectedThemeId });
    try {
      const allKeywords = userPlan?.toLowerCase() === 'diamond' 
        ? [...selectedKeywords, ...customKeywords.split(',').map(k => k.trim()).filter(k => k)]
        : [];
      const finalPrompt = allKeywords.length > 0 
        ? `Keywords: ${allKeywords.join(', ')}\n\nDescription: ${prompt}`
        : prompt;
      const content = await generateWebsiteContent(finalPrompt);
      
      // Validate JSON
      let validatedContent = content;
      try {
        let cleanJson = content.trim();
        
        const tryParse = (json: string) => {
          try {
            return JSON.parse(json);
          } catch (e) {
            // Try to fix common issues like unescaped newlines in strings
            const fixedJson = json.replace(/(?<!\\)\n/g, '\\n').replace(/(?<!\\)\r/g, '\\r');
            try {
              return JSON.parse(fixedJson);
            } catch (e2) {
              // If it's still failing, it might be truncated
              // Try to close open structures (very basic repair)
              let repaired = json;
              
              // If truncated mid-string
              if ((repaired.match(/"/g) || []).length % 2 !== 0) {
                repaired += '"';
              }
              
              const openBraces = (repaired.match(/\{/g) || []).length;
              const closeBraces = (repaired.match(/\}/g) || []).length;
              const openBrackets = (repaired.match(/\[/g) || []).length;
              const closeBrackets = (repaired.match(/\]/g) || []).length;
              
              for (let i = 0; i < openBrackets - closeBrackets; i++) repaired += ']';
              for (let i = 0; i < openBraces - closeBraces; i++) repaired += '}';
              
              try {
                return JSON.parse(repaired);
              } catch (e3) {
                throw e; // Throw original error if repair fails
              }
            }
          }
        };

        try {
          tryParse(cleanJson);
          validatedContent = cleanJson;
        } catch (parseErr) {
          // Fallback to cleaning if direct parse fails
          // Remove markdown code blocks if present
          cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/```$/, '').trim();
          
          // Handle potential nested markdown
          if (cleanJson.includes('```json')) {
            const match = cleanJson.match(/```json\s*([\s\S]*?)\s*```/);
            if (match) cleanJson = match[1].trim();
          } else if (cleanJson.includes('```')) {
            const match = cleanJson.match(/```\s*([\s\S]*?)\s*```/);
            if (match) cleanJson = match[1].trim();
          }

          tryParse(cleanJson);
          validatedContent = cleanJson;
        }
      } catch (e) {
        console.error("Generated content is not valid JSON:", e);
        console.log("Raw content:", content);
        throw new Error("The AI generated an invalid website structure. Please try again with a slightly different prompt.");
      }
      
      // Save to user's websites
      // Force the use of the user's default affiliate link
      const userAffiliateLink = (referrer ? `https://rizzosai.com/?ref=${referrer}` : (username ? `https://rizzosai.com/?ref=${username}` : `https://rizzosai.com`));
      const websiteData: any = {
        niche: domainName || 'Custom Website',
        affiliateLink: userAffiliateLink,
        domainName: domainName || 'My Website',
        websiteTitle: websiteTitle || '',
        websiteDescription: websiteDescription || '',
        prompt: prompt || '',
        uid: auth.currentUser?.uid,
        themeId: selectedThemeId,
        contentJson: validatedContent || '{}',
        status: 'Saved',
        createdAt: serverTimestamp(),
        sitemap: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${domainName ? `https://${domainName}` : `${window.location.origin}/site/${auth.currentUser?.uid}/${selectedWebsite?.id || 'new'}`}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`
      };

      if (userPlan?.toLowerCase() === 'diamond') {
        websiteData.keywords = allKeywords;
        websiteData.customKeywords = customKeywords || '';
        websiteData.googleMetaTag = googleMetaTag || '';
      }

      let siteId = selectedWebsite?.id;

      if (selectedWebsite) {
        try {
          await updateDoc(doc(db, 'users', auth.currentUser.uid, 'websites', selectedWebsite.id), websiteData);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}/websites/${selectedWebsite.id}`);
        }
      } else {
        try {
          const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'websites'), websiteData);
          siteId = docRef.id;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/websites`);
        }
      }

      // Update Domain Mapping
      if (domainName) {
        try {
          // Sanitize domainName to prevent slashes which cause invalid document paths
          const sanitizedDomain = domainName.replace(/\//g, '_');
          await setDoc(doc(db, 'domain_mappings', sanitizedDomain), {
            userId: auth.currentUser.uid,
            siteId: siteId,
            updatedAt: serverTimestamp()
          }, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `domain_mappings/${domainName}`);
        }
      }

      setGeneratedContent(content);
      setSuccess(true);
      setPrompt('');
      setCustomKeywords('');
      setGoogleMetaTag('');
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
    await trackInteraction('delete_website', { websiteId: siteId });
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'websites', siteId));
      setDeletingId(null);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `users/${auth.currentUser.uid}/websites/${siteId}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (siteId: string, currentStatus: string) => {
    if (!auth.currentUser) return;
    const newStatus = currentStatus === 'Live' ? 'Saved' : 'Live';
    await trackInteraction('publish_website', { websiteId: siteId, newStatus });
    
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'websites', siteId), {
        status: newStatus,
        publishedAt: newStatus === 'Live' ? serverTimestamp() : null
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}/websites/${siteId}`);
    }
  };

  return (
    <div ref={topRef} className="max-w-4xl mx-auto space-y-12 py-10 px-4">
      {selectedWebsite && (
        <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600">
              <Layout className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-red-900">Editing Website</p>
              <p className="text-xs text-red-600">{selectedWebsite.websiteTitle || 'Untitled'}</p>
            </div>
          </div>
          <button 
            onClick={resetForm}
            className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100 rounded-xl transition-colors"
          >
            Cancel Edit
          </button>
        </div>
      )}

      <section className="max-w-2xl mx-auto space-y-10">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-red-500/10 rounded-3xl flex items-center justify-center mx-auto text-red-600">
            <Globe className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-bold text-zinc-900">AI Website Builder</h2>
          <p className="text-zinc-500">Describe the website you want to build. Our AI will generate a complete, professional site tailored to your exact needs.</p>
          <button onClick={testEmail} className="mt-2 px-4 py-2 bg-zinc-900 text-white text-sm rounded-lg hover:bg-zinc-700 transition-colors">Test SendGrid Email</button>
        </div>

          <div className="space-y-8">
            {/* Basic Section - Always Visible */}
            <div className="p-8 bg-white border border-zinc-100 rounded-3xl shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-zinc-900">Basic Website Setup</h3>
                <button
                  onClick={fetchTrends}
                  disabled={fetchingTrends}
                  className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-bold hover:bg-red-100 transition-all disabled:opacity-50"
                >
                  {fetchingTrends ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                  {fetchingTrends ? 'Fetching...' : 'Fetch Trends'}
                </button>
              </div>
              <div className="space-y-4">
                <label htmlFor="website-title" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Website Customization</label>
                <div className="relative">
                  <input
                    id="website-title"
                    name="website-title"
                    type="text"
                    autoComplete="off"
                    placeholder="Website Title"
                    value={websiteTitle}
                    onChange={(e) => setWebsiteTitle(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                  />
                  <GenerateButton onGenerate={() => generateField('title')} isLoading={fieldLoading === 'title'} />
                </div>
                <label htmlFor="website-description" className="sr-only">Website Description</label>
                <div className="relative">
                  <textarea
                    id="website-description"
                    name="website-description"
                    placeholder="Website Description"
                    value={websiteDescription}
                    onChange={(e) => setWebsiteDescription(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                    rows={3}
                  />
                  <GenerateButton onGenerate={() => generateField('description')} isLoading={fieldLoading === 'description'} />
                </div>
                <label htmlFor="website-theme" className="sr-only">Website Theme</label>
                <select
                  id="website-theme"
                  name="website-theme"
                  value={selectedThemeId}
                  onChange={(e) => setSelectedThemeId(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                >
                  {THEMES.map(theme => (
                    <option key={theme.id} value={theme.id}>{theme.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-4">
                <label htmlFor="website-prompt" className="text-sm font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                  Describe Your Website
                  <button
                    onClick={handleImprovePrompt}
                    disabled={improvingPrompt || !prompt}
                    className="flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 disabled:opacity-50"
                    title="Improve prompt"
                  >
                    {improvingPrompt ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                    Improve
                  </button>
                </label>
                <textarea
                  id="website-prompt"
                  name="prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., A professional website for a carpentry business in Seattle specializing in custom cabinets and furniture..."
                  className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900 min-h-[120px] resize-y"
                />
              </div>
            </div>

            {/* Advanced Section - Pro/Diamond Only */}
            {(userPlan?.toLowerCase() === 'pro' || userPlan?.toLowerCase() === 'diamond') ? (
              <div className="p-8 bg-white border border-zinc-100 rounded-3xl shadow-sm space-y-6">
                <h3 className="text-xl font-bold text-zinc-900">Advanced AI Features</h3>
                <div className="space-y-4">
                  <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Select Keywords</label>
                  <div className="flex flex-wrap gap-2">
                    {KEYWORDS.map(keyword => (
                      <button
                        key={keyword}
                        onClick={() => toggleKeyword(keyword)}
                        className={cn(
                          "px-4 py-2 rounded-full text-sm font-medium transition-all border",
                          selectedKeywords.includes(keyword)
                            ? "bg-red-500 text-white border-red-500 shadow-md shadow-red-500/20"
                            : "bg-white text-zinc-600 border-zinc-200 hover:border-red-200 hover:bg-red-50"
                        )}
                      >
                        {keyword}
                      </button>
                    ))}
                  </div>
                </div>

                {userPlan?.toLowerCase() === 'diamond' && (
                  <>
                    <div className="space-y-4">
                      <label htmlFor="custom-keywords" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Custom Keywords</label>
                      <input
                        id="custom-keywords"
                        name="custom-keywords"
                        type="text"
                        autoComplete="off"
                        placeholder="Add your own keywords (comma separated)..."
                        value={customKeywords}
                        onChange={(e) => setCustomKeywords(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                      />
                    </div>

                    <div className="space-y-4">
                      <label htmlFor="google-meta-tag" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Google Search Console Verification</label>
                      <input
                        id="google-meta-tag"
                        name="google-meta-tag"
                        type="text"
                        autoComplete="off"
                        placeholder='e.g., <meta name="google-site-verification" content="..." />'
                        value={googleMetaTag}
                        onChange={(e) => setGoogleMetaTag(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
                      />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="p-8 rounded-3xl bg-zinc-900 text-white space-y-8">
                <div className="space-y-4">
                  <h3 className="text-xl font-bold">Unlock Pro & Diamond Features</h3>
                  <p className="text-zinc-400 text-sm">Upgrade to Pro or Diamond to access advanced AI keyword selection, custom keywords, and Google Search Console verification.</p>
                </div>
                <div className="bg-white rounded-2xl p-6">
                  <PricingContent forcedReferrer={referrer} />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="primary-link" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Primary Link (Optional)</label>
              <input
                id="primary-link"
                name="primary-link"
                type="url"
                autoComplete="url"
                placeholder="https://your-booking-link.com"
                value={affiliateLink}
                onChange={(e) => setAffiliateLink(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="domain-name" className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Website Name / Domain</label>
              <input
                id="domain-name"
                name="domain-name"
                type="text"
                autoComplete="off"
                placeholder="Seattle Custom Carpentry"
                value={domainName}
                onChange={(e) => setDomainName(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="color-theme" className="text-sm font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Color Theme
              </label>
              <select
                id="color-theme"
                name="color-theme"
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

          <div className="flex gap-4">
            <button
              onClick={handleBuild}
              disabled={loading}
              className="flex-1 py-5 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
              {selectedWebsite ? 'Update Website' : 'Build My Website'}
            </button>
            {selectedWebsite && (
              <button
                onClick={resetForm}
                className="bg-zinc-100 hover:bg-zinc-200 text-zinc-600 font-bold py-5 px-8 rounded-2xl transition-all"
              >
                New Website
              </button>
            )}
          </div>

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
                  <div className="absolute top-3 right-3 z-30 flex gap-2">
                    <button 
                      onClick={() => loadWebsite(site)}
                      className="p-2 text-zinc-600 bg-white/90 backdrop-blur-sm hover:bg-zinc-50 rounded-full transition-all border border-zinc-100 shadow-md"
                      title="Edit Website"
                    >
                      <Layout className="w-4 h-4" />
                    </button>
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
                        domainName={site.domainName}
                        keywords={site.keywords}
                        googleMetaTag={site.googleMetaTag}
                        username={username}
                        referrer={referrer}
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
                          href={site.domainName ? (site.domainName.startsWith('http') ? site.domainName : `https://${site.domainName}`) : (username ? `https://${BASE_URL}/${username}` : `https://${BASE_URL}/site/${auth.currentUser?.uid}/${site.id}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-red-600 font-medium truncate block hover:underline"
                        >
                          {site.domainName ? site.domainName : (username ? `${BASE_URL}/${username}` : `${BASE_URL}/site/${auth.currentUser?.uid}/${site.id}`)}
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
                      <Link
                        to={`/dashboard/domains?siteId=${site.id}`}
                        className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm bg-zinc-900 text-white hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-900/20"
                      >
                        <Globe className="w-4 h-4" />
                        Connect Domain
                      </Link>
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

      {/* Download Action */}
      <div className="bg-blue-600 rounded-3xl p-8 text-white shadow-xl shadow-blue-600/20 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
            <Download className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-xl font-bold mb-1">Download Source Code</h3>
            <p className="text-blue-100 text-sm">Get the full project files and setup instructions for your own server.</p>
          </div>
        </div>
        <div className="flex flex-col gap-3 w-full md:w-auto">
          <button
            onClick={handleDownload}
            className="px-12 py-4 bg-white text-blue-600 rounded-2xl font-bold hover:bg-blue-50 transition-all shadow-lg"
          >
            Download .ZIP
          </button>
          <button
            onClick={handleDeployToCloudflare}
            className="px-12 py-4 bg-orange-600 text-white rounded-2xl font-bold hover:bg-orange-700 transition-all shadow-lg"
          >
            Deploy to Cloudflare
          </button>
        </div>
      </div>
    </div>
  );
}


