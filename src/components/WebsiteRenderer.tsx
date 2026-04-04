import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { generateLegalContent } from '../utils/legalContent';
import Markdown from 'react-markdown';
import { jsPDF } from 'jspdf';
import { Info, Lightbulb, Star, AlertTriangle, ShieldCheck, Mail, Send, CheckCircle2, ChevronDown, ArrowRight, Wand2, Loader2, Download } from 'lucide-react';
import { THEMES } from '../constants/themes';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { FAQS } from '../constants/faq';
import { motion } from 'framer-motion';
import { regenerateSection } from '../services/aiService';
import { saveAs } from 'file-saver';
import { generateGuide } from '../utils/guideGenerator';

import { jsonrepair } from 'jsonrepair';

interface ContentBlock {
  type: 'text' | 'info' | 'tip' | 'highlight' | 'warning';
  title?: string;
  content: string;
}

interface WebsiteData {
  seo?: {
    title?: string;
    description?: string;
  };
  design?: {
    colors?: {
      primary?: string;
      secondary?: string;
      background?: string;
      text?: string;
    };
    fonts?: {
      heading?: string;
      body?: string;
    };
  };
  hero?: {
    headline?: string;
    subheadline?: string;
    cta?: string;
    image?: string;
  };
  affiliateDisclosure?: string;
  about?: {
    title?: string;
    content?: string;
  };
  features?: Array<{
    title?: string;
    description?: string;
  }>;
  howItWorks?: Array<{
    title?: string;
    description?: string;
  }>;
  testimonials?: Array<{
    name?: string;
    role?: string;
    quote?: string;
  }>;
  blogs?: Array<{
    id: string;
    title: string;
    excerpt: string;
    content: string;
    date: string;
    author: string;
    image: string;
    category: string;
  }>;
  cta?: {
    title?: string;
    description?: string;
    buttonText?: string;
  };
}

export default function WebsiteRenderer({ 
  contentJson, 
  affiliateLink = '#', 
  themeId = 'classic-red',
  websiteId,
  ownerId,
  domainName = 'My Website',
  username = '',
  referrer = '',
  isEditing = false,
  onUpdateContent,
  keywords = [],
  googleMetaTag = ''
}: { 
  contentJson: string, 
  affiliateLink?: string,
  themeId?: string,
  websiteId?: string,
  ownerId?: string,
  domainName?: string,
  username?: string,
  referrer?: string,
  isEditing?: boolean,
  onUpdateContent?: (newContentJson: string) => void,
  keywords?: string[],
  googleMetaTag?: string
}) {
  const [activePage, setActivePage] = useState<'home' | 'privacy' | 'terms' | 'disclaimer' | 'contact' | 'blog' | 'blog-list' | 'pricing'>('home');
  const [selectedBlogId, setSelectedBlogId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [activeFaqs, setActiveFaqs] = useState<number[]>([]);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    if (window.location.hash === '#faq') {
      const element = document.getElementById('faq');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, []);

  let data: WebsiteData = {};
  try {
    let cleanJson = contentJson.trim();
    
    const tryParse = (json: string) => {
      try {
        // First try standard parse
        const parsed = JSON.parse(json);
        return parsed.website || parsed.data || parsed.content || parsed;
      } catch (e) {
        try {
          // Try jsonrepair for more robust fixing
          const repaired = jsonrepair(json);
          const parsed = JSON.parse(repaired);
          return parsed.website || parsed.data || parsed.content || parsed;
        } catch (e2) {
          // Fallback to manual cleaning if jsonrepair fails
          const fixedJson = json.replace(/(?<!\\)\n/g, '\\n').replace(/(?<!\\)\r/g, '\\r');
          try {
            const repaired = jsonrepair(fixedJson);
            const parsed = JSON.parse(repaired);
            return parsed.website || parsed.data || parsed.content || parsed;
          } catch (e3) {
            // If it's still failing, it might be severely truncated
            // Try one last-ditch effort with manual closing
            let manualRepair = json;
            if ((manualRepair.match(/"/g) || []).length % 2 !== 0) manualRepair += '"';
            const openBraces = (manualRepair.match(/\{/g) || []).length;
            const closeBraces = (manualRepair.match(/\}/g) || []).length;
            const openBrackets = (manualRepair.match(/\[/g) || []).length;
            const closeBrackets = (manualRepair.match(/\]/g) || []).length;
            for (let i = 0; i < openBrackets - closeBrackets; i++) manualRepair += ']';
            for (let i = 0; i < openBraces - closeBraces; i++) manualRepair += '}';
            
            try {
              const parsed = JSON.parse(manualRepair);
              return parsed.website || parsed.data || parsed.content || parsed;
            } catch (e4) {
              throw e; // Throw original error if all repair attempts fail
            }
          }
        }
      }
    };

    try {
      data = tryParse(cleanJson);
    } catch (parseErr) {
      // Fallback to cleaning if direct parse fails
      // Remove markdown code blocks if present
      cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/```$/, '').trim();
      
      // Sometimes the model might still include markdown even with responseMimeType
      if (cleanJson.includes('```json')) {
        const match = cleanJson.match(/```json\s*([\s\S]*?)\s*```/);
        if (match) cleanJson = match[1].trim();
      } else if (cleanJson.includes('```')) {
        const match = cleanJson.match(/```\s*([\s\S]*?)\s*```/);
        if (match) cleanJson = match[1].trim();
      }

      data = tryParse(cleanJson);
    }
  } catch (e) {
    console.error("Failed to parse website JSON", e);
    console.log("Raw content:", contentJson);
    
    const copyDebugInfo = () => {
      navigator.clipboard.writeText(contentJson);
      alert("Debug info copied to clipboard! Please share this with support.");
    };

    return (
      <div className="p-8 text-center space-y-4">
        <div className="text-red-500 font-bold">
          Error loading website preview. Invalid content format.
        </div>
        <p className="text-zinc-500 text-sm max-w-md mx-auto">
          The AI generated content that couldn't be parsed. This usually happens if the content is too long or the format is unexpected.
        </p>
        <div className="flex items-center justify-center gap-4">
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-zinc-900 text-white rounded-lg text-sm font-bold"
          >
            Try Refreshing
          </button>
          <button 
            onClick={copyDebugInfo}
            className="px-4 py-2 bg-zinc-100 text-zinc-600 rounded-lg text-sm font-bold hover:bg-zinc-200 transition-colors"
          >
            Copy Debug Info
          </button>
        </div>
      </div>
    );
  }

  const baseTheme = THEMES.find(t => t.id === themeId) || THEMES[0];
  const theme = {
    ...baseTheme,
    primary: data.design?.colors?.primary || baseTheme.primary,
    secondary: data.design?.colors?.secondary || baseTheme.secondary,
    bg: data.design?.colors?.background || baseTheme.bg,
  };

  const toggleFaq = (index: number) => {
    setActiveFaqs(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index) 
        : [...prev, index]
    );
  };

  const faqs = FAQS.map(faq => ({
    q: faq.q.replace(/\[DOMAIN\]/g, domainName),
    a: faq.a.replace(/\[DOMAIN\]/g, domainName)
  }));

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || submitting) return;

    setSubmitting(true);
    try {
      const leadRef = await addDoc(collection(db, 'leads'), {
        email,
        name,
        websiteId: websiteId || 'preview',
        ownerId: ownerId || 'preview',
        affiliateLink,
        source: window.location.href,
        createdAt: serverTimestamp()
      });
      console.log('Lead created:', leadRef.id, 'Affiliate Link:', affiliateLink);
      setSubmitted(true);
      setEmail('');
      setName('');

      // Generate and download guide as PDF
      const dynamicAffiliateLink = `${window.location.origin}/r/${leadRef.id}`;
      const guideContent = `
==========================================================
   YOUR EXCLUSIVE GUIDE & RESOURCES
==========================================================

Thank you for subscribing to ${domainName}!

As promised, here is your exclusive guide to getting 
started and finding success in this niche.

1. GETTING STARTED
The first step is always the hardest. We've compiled 
the best resources to help you hit the ground running.

2. TOP RECOMMENDATION
If you're looking for the best tool to help you 
succeed, we highly recommend checking out our 
primary partner:
${dynamicAffiliateLink}

3. STAY CONNECTED
We'll be sending more tips and tricks to your inbox 
soon. Stay tuned!

To your success,
The ${domainName} Team
==========================================================
`;
      const doc = new jsPDF();
      doc.setFontSize(12);
      const lines = doc.splitTextToSize(guideContent, 180);
      doc.text(lines, 10, 10);
      
      // Add clickable link - use the actual affiliateLink
      const absoluteAffiliateLink = affiliateLink.startsWith('http') ? affiliateLink : `${window.location.origin}${affiliateLink.startsWith('/') ? '' : '/'}${affiliateLink}`;
      doc.textWithLink('Click here to get started', 10, 100, { url: absoluteAffiliateLink });
      
      doc.save(`${domainName.replace(/\s+/g, '_')}_Guide.pdf`);

      // Automatically redirect back to the current page after 5 seconds
      if (!isEditing) {
        setTimeout(() => {
          window.location.href = 'https://rizzosai.com/karrots';
        }, 5000);
      }

      // Send welcome email
      await fetch('/api/send-welcome-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: email, name, domainName })
      });
    } catch (err) {
      console.error("Error submitting lead:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegenerateSection = async () => {
    if (!editingSection || !editPrompt || !onUpdateContent) return;
    setIsRegenerating(true);
    try {
      const newJson = await regenerateSection(contentJson, editingSection, editPrompt);
      onUpdateContent(newJson);
      setEditingSection(null);
      setEditPrompt('');
    } catch (err) {
      console.error("Error regenerating section:", err);
      alert("Failed to regenerate section. Please try again.");
    } finally {
      setIsRegenerating(false);
    }
  };

  const EditableSection = ({ sectionName, children }: { sectionName: string, children: React.ReactNode }) => {
    if (!isEditing) return <>{children}</>;
    return (
      <div className="relative group">
        <div className="absolute top-4 right-4 z-50 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => setEditingSection(sectionName)}
            className="px-4 py-2 bg-zinc-900 text-white text-sm font-bold rounded-lg shadow-lg flex items-center gap-2 hover:bg-zinc-800"
          >
            <Wand2 className="w-4 h-4" />
            Edit with AI
          </button>
        </div>
        <div className="group-hover:ring-4 ring-zinc-900/10 transition-all rounded-3xl">
          {children}
        </div>
      </div>
    );
  };

  const renderPricingPage = () => {
    return (
      <div className="min-h-screen bg-white text-zinc-900 py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={() => setActivePage('home')}
            className="mb-8 font-medium flex items-center gap-2 hover:opacity-80 transition-opacity"
            style={{ color: theme.primary }}
          >
            &larr; Back to Home
          </button>
          <div className="text-center space-y-6">
            <h1 className="text-4xl font-bold">Pricing</h1>
            <p className="text-zinc-500">Choose the plan that's right for you.</p>
            <a 
              href={affiliateLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-8 py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg"
              style={{ backgroundColor: theme.primary }}
            >
              Get Started
            </a>
          </div>
        </div>
      </div>
    );
  };

  const renderLegalPage = (type: 'privacy' | 'terms' | 'disclaimer' | 'contact') => {
    const content = generateLegalContent(type, domainName, affiliateLink, data.hero?.headline);
    return (
      <div className="min-h-screen bg-white text-zinc-900 py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={() => setActivePage('home')}
            className="mb-8 font-medium flex items-center gap-2 hover:opacity-80 transition-opacity"
            style={{ color: theme.primary }}
          >
            &larr; Back to Home
          </button>
          <div className="prose prose-lg max-w-none text-zinc-600">
            <Markdown>{content}</Markdown>
          </div>
        </div>
      </div>
    );
  };

  const renderBlogDetail = (blogId: string) => {
    const blog = data.blogs?.find(b => b.id === blogId);
    if (!blog) {
      setTimeout(() => setActivePage('home'), 0);
      return null;
    }

    return (
      <div className="min-h-screen bg-white text-zinc-900 py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={() => {
              setActivePage('home');
              setSelectedBlogId(null);
            }}
            className="mb-8 font-medium flex items-center gap-2 hover:opacity-80 transition-opacity"
            style={{ color: theme.primary }}
          >
            &larr; Back to Home
          </button>
          
          <article className="space-y-8">
            <div className="aspect-video rounded-3xl overflow-hidden border border-zinc-100">
              <img 
                src={blog.image} 
                alt={blog.title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                <span>{blog.date}</span>
                <span>By {blog.author}</span>
                <span className="px-2 py-0.5 bg-zinc-100 rounded-full text-zinc-600">
                  {blog.category}
                </span>
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-zinc-900 leading-tight">
                {blog.title}
              </h1>
            </div>

            <div className="prose prose-lg max-w-none text-zinc-600">
              <Markdown>{blog.content.replace(/\[DYNAMIC_AFFILIATE_LINK\]/g, affiliateLink)}</Markdown>
            </div>

            <div className="pt-12 border-t border-zinc-100 flex flex-col items-center gap-12">
              <button 
                onClick={() => {
                  setActivePage('home');
                  setSelectedBlogId(null);
                }}
                className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors"
              >
                &larr; Back to Home
              </button>

              <div className="bg-zinc-50 p-8 rounded-3xl text-center space-y-6 w-full">
                <h3 className="text-2xl font-bold">Ready to take the next step?</h3>
                <p className="text-zinc-500">Join thousands of others and get started today.</p>
                <a 
                  href={affiliateLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-8 py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
                  style={{ backgroundColor: theme.primary }}
                >
                  Get Started
                </a>
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  };

  const renderBlogList = () => {
    return (
      <div className="min-h-screen bg-white text-zinc-900 py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <button 
            onClick={() => setActivePage('home')}
            className="mb-12 font-medium flex items-center gap-2 hover:opacity-80 transition-opacity"
            style={{ color: theme.primary }}
          >
            &larr; Back to Home
          </button>
          
          <div className="text-center mb-16">
            <h1 className="text-5xl font-bold tracking-tight mb-4">Our Blog</h1>
            <p className="text-zinc-500 text-xl">Latest insights and strategies from {domainName}.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {data.blogs?.map((post, i) => (
              <div 
                key={i} 
                className="bg-white rounded-3xl border border-zinc-100 overflow-hidden hover:shadow-xl transition-all group cursor-pointer"
                onClick={() => {
                  setSelectedBlogId(post.id);
                  setActivePage('blog');
                  window.scrollTo(0, 0);
                }}
              >
                <div className="aspect-video overflow-hidden">
                  <img 
                    src={post.image} 
                    alt={post.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-8 space-y-4">
                  <div className="flex items-center gap-3 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    <span>{post.date}</span>
                    <span className="w-1 h-1 bg-zinc-300 rounded-full" />
                    <span>{post.category}</span>
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-red-600 transition-colors line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-zinc-500 text-sm line-clamp-2">
                    {post.excerpt}
                  </p>
                  <div className="pt-4 flex items-center gap-2 text-red-600 font-bold text-sm" style={{ color: theme.primary }}>
                    Read Full Article <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderBlock = (block: ContentBlock, idx: number) => {
    const icons = {
      text: null,
      info: <Info className="w-6 h-6" style={{ color: theme.primary }} />,
      tip: <Lightbulb className="w-6 h-6" style={{ color: theme.accent }} />,
      highlight: <Star className="w-6 h-6" style={{ color: theme.primary }} />,
      warning: <AlertTriangle className="w-6 h-6 text-red-600" />
    };

    const bgColors = {
      text: 'bg-white',
      info: 'bg-blue-50 border-blue-100',
      tip: 'bg-amber-50 border-amber-100',
      highlight: 'bg-red-50 border-red-100',
      warning: 'bg-red-50 border-red-200'
    };

    return (
      <div key={idx + '-' + block.type} className={`p-8 rounded-3xl border ${bgColors[block.type || 'text']} transition-all hover:shadow-md space-y-4`}>
        <div className="flex items-center gap-3">
          {icons[block.type || 'text']}
          <h3 className="text-2xl font-bold text-zinc-900">{block.title}</h3>
        </div>
        <div className="prose prose-zinc max-w-none text-zinc-600">
          <Markdown>{(block.content || '').replace(/\[DYNAMIC_AFFILIATE_LINK\]/g, affiliateLink)}</Markdown>
        </div>
      </div>
    );
  };

  const headingFont = data.design?.fonts?.heading || 'Inter';
  const bodyFont = data.design?.fonts?.body || 'Inter';
  const customColors = data.design?.colors || {};

  const dynamicStyles = {
    backgroundColor: customColors.background || theme.bg,
    color: customColors.text || '#18181b',
    fontFamily: `"${bodyFont}", sans-serif`,
    '--color-primary': customColors.primary || theme.primary,
    '--color-secondary': customColors.secondary || theme.secondary,
  } as React.CSSProperties;

  return (
    <div className="w-full min-h-screen" style={dynamicStyles}>
      <Helmet>
        {data.seo?.title && <title>{data.seo.title}</title>}
        {data.seo?.description && <meta name="description" content={data.seo.description} />}
        {keywords.length > 0 && <meta name="keywords" content={keywords.join(', ')} />}
        {googleMetaTag && <div dangerouslySetInnerHTML={{ __html: googleMetaTag }} />}
        <link 
          href={`https://fonts.googleapis.com/css2?family=${headingFont.replace(/ /g, '+')}:wght@400;700;800&family=${bodyFont.replace(/ /g, '+')}:wght@400;500;600&display=swap`} 
          rel="stylesheet" 
        />
        <style>{`
          h1, h2, h3, h4, h5, h6, .font-heading {
            font-family: "${headingFont}", sans-serif !important;
          }
        `}</style>
      </Helmet>

      {activePage === 'blog' && selectedBlogId ? (
        renderBlogDetail(selectedBlogId)
      ) : activePage === 'blog-list' ? (
        renderBlogList()
      ) : activePage === 'pricing' ? (
        renderPricingPage()
      ) : activePage !== 'home' ? (
        renderLegalPage(activePage as any)
      ) : (
        <>
          {/* Affiliate Disclosure Banner */}
          {data.affiliateDisclosure && (
            <div className="bg-zinc-50 border-b border-zinc-100 py-3 px-6">
              <div className="max-w-6xl mx-auto flex items-center gap-3 text-[10px] md:text-xs text-zinc-500 uppercase tracking-widest font-bold">
                <ShieldCheck className="w-4 h-4" style={{ color: theme.primary }} />
                <span>Affiliate Disclosure: This site contains affiliate links. We may earn a commission at no extra cost to you.</span>
              </div>
            </div>
          )}

          {/* Hero Section */}
          {data.hero && (
            <EditableSection sectionName="hero">
              <section className="py-24 px-6 text-center relative overflow-hidden" style={{ backgroundColor: theme.secondary, color: theme.accent }}>
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                  <div className="absolute top-0 left-0 w-full h-full" style={{ background: `radial-gradient(circle at 50% 50%, ${theme.primary} 0%, transparent 50%)` }} />
                </div>
                <div className="max-w-4xl mx-auto space-y-6 relative z-10">
                  <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight" style={{ color: theme.accent }}>
                    {data.hero.headline || 'Welcome to Our Site'}
                  </h1>
                  <p className="text-xl opacity-80 max-w-2xl mx-auto">
                    {data.hero.subheadline || 'Discover the best products in this niche.'}
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
                    {affiliateLink.startsWith('http') ? (
                      <a 
                        href={affiliateLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block px-10 py-5 font-bold rounded-full transition-all text-lg shadow-xl hover:scale-105 active:scale-95"
                        style={{ backgroundColor: theme.primary, color: theme.accent === '#ffffff' ? '#ffffff' : theme.secondary }}
                      >
                        {data.hero.cta || 'Get Started Now'}
                      </a>
                    ) : (
                      <a 
                        href={affiliateLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block px-10 py-5 font-bold rounded-full transition-all text-lg shadow-xl hover:scale-105 active:scale-95"
                        style={{ backgroundColor: theme.primary, color: theme.accent === '#ffffff' ? '#ffffff' : theme.secondary }}
                      >
                        {data.hero.cta || 'Get Started Now'}
                      </a>
                    )}
                  </div>
                </div>
              </section>
            </EditableSection>
          )}

          {/* Detailed Disclosure Section (PayPal Compliance) */}
          {data.affiliateDisclosure && (
            <section className="py-12 px-6 bg-white border-b border-zinc-50">
              <div className="max-w-4xl mx-auto p-8 rounded-3xl bg-zinc-50 border border-zinc-100 italic text-zinc-500 text-sm leading-relaxed relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <ShieldCheck className="w-12 h-12" />
                </div>
                <p className="font-bold mb-2 not-italic text-zinc-900 uppercase tracking-wider text-xs flex items-center gap-2">
                  <Info className="w-4 h-4" style={{ color: theme.primary }} />
                  Transparency & Affiliate Disclosure
                </p>
                {data.affiliateDisclosure}
              </div>
            </section>
          )}

          {/* Trust Badges Section */}
          <section className="py-12 px-6 bg-white">
            <div className="max-w-6xl mx-auto flex flex-wrap justify-center gap-8 md:gap-16 opacity-40 grayscale hover:grayscale-0 transition-all">
              <div className="flex items-center gap-2 font-bold text-zinc-400"><ShieldCheck className="w-5 h-5" /> Secure Payments</div>
              <div className="flex items-center gap-2 font-bold text-zinc-400"><Star className="w-5 h-5" /> Top Rated Reviews</div>
              <div className="flex items-center gap-2 font-bold text-zinc-400"><Info className="w-5 h-5" /> Verified Content</div>
              <div className="flex items-center gap-2 font-bold text-zinc-400"><Star className="w-5 h-5" /> Trusted Partners</div>
            </div>
          </section>

          {/* About Section */}
          {data.about && (
            <EditableSection sectionName="about">
              <section className="py-24 px-6 bg-white">
                <div className="max-w-4xl mx-auto space-y-10">
                  <div className="text-center space-y-4">
                    <h2 className="text-4xl font-bold text-zinc-900">{data.about.title || 'About Us'}</h2>
                    <div className="w-20 h-1.5 mx-auto rounded-full" style={{ backgroundColor: theme.primary }} />
                  </div>
                  <div className="prose prose-lg max-w-none text-zinc-600">
                    <Markdown>{(data.about.content || 'We provide the best recommendations and reviews.').replace(/\[(AFFILIATE_LINK|PRIMARY_LINK)\]/g, affiliateLink)}</Markdown>
                  </div>
                </div>
              </section>
            </EditableSection>
          )}

          {/* Features Section */}
          {data.features && data.features.length > 0 && (
            <EditableSection sectionName="features">
              <section className="py-24 px-6 bg-zinc-50 border-y border-zinc-100">
                <div className="max-w-6xl mx-auto">
                  <h2 className="text-4xl font-bold text-center mb-16">Key Features & Benefits</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    {data.features.map((feature, idx) => (
                      <div key={feature.title || idx} className="p-10 rounded-[2.5rem] bg-white border border-zinc-100 transition-all hover:shadow-2xl group">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-6 group-hover:text-white transition-all" style={{ backgroundColor: `${theme.primary}10`, color: theme.primary }}>
                          <Star className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold mb-4 text-zinc-900">{feature.title}</h3>
                        <p className="text-zinc-600 leading-relaxed">{feature.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </EditableSection>
          )}

          {/* Newsletter Section (Email Capture) */}
          <section className="py-24 px-6 bg-zinc-900 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-red-600/10 blur-[120px] rounded-full translate-x-1/2" />
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
              <div>
                <span className="inline-block px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-widest mb-6">
                  Stay Updated
                </span>
                <h2 className="text-4xl md:text-5xl font-bold mb-6">Join Our Newsletter</h2>
                <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
                  Subscribe to our newsletter to get the latest updates, exclusive offers, and expert insights delivered straight to your inbox.
                </p>
                <ul className="space-y-4 mb-10">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                    <span><strong className="text-white">Exclusive Offers:</strong> Be the first to know about our special promotions and discounts.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                    <span><strong className="text-white">Expert Insights:</strong> Receive valuable tips and strategies from our team of experts.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                    <span><strong className="text-white">Latest News:</strong> Stay up-to-date with our newest features and announcements.</span>
                  </li>
                </ul>
              </div>
              <div className="bg-white p-10 rounded-3xl text-zinc-900 shadow-2xl">
                <h3 className="text-2xl font-bold mb-2">Subscribe Now</h3>
                <p className="text-zinc-500 mb-8">Enter your details below to join our growing community.</p>
                
                {submitted ? (
                  <div className="p-8 text-center space-y-6 bg-green-50 rounded-3xl border border-green-100 shadow-inner">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-10 h-10 text-green-600" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-2xl font-bold text-green-900">Your Guide is Ready!</h4>
                      <p className="text-green-700">
                        Thank you for subscribing. We've captured your details and your free guide is now available for download.
                      </p>
                      {!isEditing && affiliateLink !== '#' && (
                        <p className="text-green-600 text-sm font-medium animate-pulse">
                          Redirecting you back to the main page in a few seconds...
                        </p>
                      )}
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      <a 
                        href={affiliateLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-green-600 text-white font-bold rounded-2xl hover:bg-green-700 transition-all shadow-lg shadow-green-600/20 group"
                      >
                        <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
                        Download Your Free Guide
                      </a>
                      
                      <button 
                        onClick={() => setSubmitted(false)}
                        className="text-sm font-medium text-green-600 hover:text-green-700 transition-colors"
                      >
                        Send to another email
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="space-y-4" onSubmit={handleLeadSubmit}>
                    <div>
                      <label className="block text-sm font-bold mb-2">First Name</label>
                      <input 
                        type="text" 
                        placeholder="Your Name" 
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={submitting}
                        className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold mb-2">Email Address</label>
                      <input 
                        type="email" 
                        placeholder="you@example.com" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={submitting}
                        className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50" 
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={submitting}
                      className="w-full py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                      ) : (
                        <>Subscribe <Send className="w-5 h-5" /></>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>

          {/* How it Works */}
          {data.howItWorks && (
            <section className="py-24 px-6 bg-zinc-50">
              <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                  <h2 className="text-4xl font-bold tracking-tight mb-4">How it Works</h2>
                  <p className="text-zinc-500 text-lg">In just three easy steps, you can be on your way to building a valuable online asset.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                  {data.howItWorks.map((step, i) => (
                    <div key={step.title || i} className="text-center">
                      <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-3xl font-bold text-red-600 mx-auto mb-8">{i + 1}</div>
                      <h3 className="text-xl font-bold mb-4">{step.title}</h3>
                      <p className="text-zinc-600">{step.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Testimonials Section */}
          {data.testimonials && data.testimonials.length > 0 && (
            <section className="py-24 px-6 bg-white border-y border-zinc-100">
              <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                  <h2 className="text-4xl font-bold tracking-tight mb-4">What Our Users Say</h2>
                  <p className="text-zinc-500 text-lg">Here's what our customers are saying about the platform.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {data.testimonials.map((t, i) => (
                    <div key={t.name || i} className="bg-zinc-50 p-8 rounded-3xl border border-zinc-100 shadow-sm">
                      <p className="text-zinc-600 italic mb-8 leading-relaxed">"{t.quote}"</p>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl" style={{ backgroundColor: theme.primary, color: '#fff' }}>
                          {t.name?.[0]}
                        </div>
                        <div>
                          <h4 className="font-bold">{t.name}</h4>
                          <p className="text-zinc-400 text-xs">{t.role}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Blog Section */}
          {data.blogs && data.blogs.length > 0 && (
            <section id="blog" className="py-24 px-6 bg-zinc-50">
              <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                  <h2 className="text-4xl font-bold tracking-tight mb-4">Latest Insights</h2>
                  <p className="text-zinc-500 text-lg">Expert strategies and tips to help you succeed.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {data.blogs.slice(0, 3).map((post) => (
                    <div 
                      key={post.id} 
                      className="bg-white rounded-3xl border border-zinc-100 overflow-hidden hover:shadow-xl transition-all group cursor-pointer"
                      onClick={() => {
                        setSelectedBlogId(post.id);
                        setActivePage('blog');
                        window.scrollTo(0, 0);
                      }}
                    >
                      <div className="aspect-video overflow-hidden">
                        <img 
                          src={post.image} 
                          alt={post.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="p-8 space-y-4">
                        <div className="flex items-center gap-3 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                          <span>{post.date}</span>
                          <span className="w-1 h-1 bg-zinc-300 rounded-full" />
                          <span>{post.category}</span>
                        </div>
                        <h3 className="text-xl font-bold group-hover:text-red-600 transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-zinc-500 text-sm line-clamp-2">
                          {post.excerpt}
                        </p>
                        <div className="pt-4 flex items-center gap-2 text-red-600 font-bold text-sm" style={{ color: theme.primary }}>
                          Read Full Article <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {data.blogs.length > 3 && (
                  <div className="mt-12 text-center">
                    <button 
                      onClick={() => {
                        setActivePage('blog-list');
                        window.scrollTo(0, 0);
                      }}
                      className="inline-flex items-center gap-2 px-8 py-4 bg-white text-zinc-900 font-bold rounded-2xl border border-zinc-200 hover:bg-zinc-50 transition-all"
                    >
                      View All Articles <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* FAQ Section */}
          <section id="faq" className="py-24 px-6 bg-white">
            <div className="max-w-4xl mx-auto">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-16">
                <h2 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
                <button 
                  onClick={() => {
                    if (activeFaqs.length === faqs.length) {
                      setActiveFaqs([]);
                    } else {
                      setActiveFaqs(faqs.map((_, i) => i));
                    }
                  }}
                  className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
                >
                  {activeFaqs.length === faqs.length ? 'Collapse All' : 'Expand All'}
                </button>
              </div>
              <div className="divide-y divide-zinc-100 border-t border-zinc-100">
                {faqs.map((faq, i) => (
                  <div key={faq.q || i} className="py-2">
                    <button 
                      onClick={() => toggleFaq(i)}
                      className="w-full py-6 text-left flex items-center justify-between group transition-all"
                    >
                      <span className="text-lg font-bold text-zinc-900 group-hover:text-red-600 transition-colors">
                        {faq.q}
                      </span>
                      <ChevronDown 
                        className={cn(
                          "w-5 h-5 text-zinc-400 transition-transform duration-300", 
                          activeFaqs.includes(i) && "rotate-180 text-red-600"
                        )} 
                      />
                    </button>
                    <motion.div
                      initial={false}
                      animate={{ 
                        height: activeFaqs.includes(i) ? "auto" : 0,
                        opacity: activeFaqs.includes(i) ? 1 : 0
                      }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="pb-8 text-zinc-500 leading-relaxed text-lg max-w-3xl">
                        {faq.a}
                      </div>
                    </motion.div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CTA Section */}
          {data.cta && (
            <section className="py-32 px-6 text-center text-white relative overflow-hidden" style={{ backgroundColor: theme.primary }}>
              <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_50%,transparent_75%)] bg-[length:250%_250%] animate-[shimmer_5s_infinite]" />
              <div className="max-w-4xl mx-auto space-y-10 relative z-10">
                <h2 className="text-5xl md:text-6xl font-bold tracking-tight leading-tight">{data.cta.title || 'Ready to Start?'}</h2>
                <p className="text-2xl opacity-90 max-w-2xl mx-auto">
                  {data.cta.description || 'Join thousands of satisfied customers today.'}
                </p>
                <a 
                  href={affiliateLink} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-block px-12 py-6 bg-white hover:bg-zinc-100 font-bold rounded-full transition-all text-xl shadow-2xl hover:scale-105 active:scale-95"
                  style={{ color: theme.primary }}
                >
                  {data.cta.buttonText || 'Claim Your Offer'}
                </a>
              </div>
            </section>
          )}
        </>
      )}
      
      {/* Footer */}
      <footer className="py-20 text-center text-zinc-500 bg-zinc-50 border-t border-zinc-200">
        <div className="max-w-4xl mx-auto px-6 flex flex-col items-center space-y-10">
          <div className="flex flex-wrap justify-center gap-10 text-sm font-bold uppercase tracking-widest">
            <button onClick={() => setActivePage('home')} className="hover:text-zinc-900 transition-colors">Home</button>
            {data.blogs && data.blogs.length > 0 && (
              <button onClick={() => {
                setActivePage('blog-list');
                window.scrollTo(0, 0);
              }} className="hover:text-zinc-900 transition-colors">Blog</button>
            )}
            <button onClick={() => setActivePage('privacy')} className="hover:text-zinc-900 transition-colors">Privacy Policy</button>
            <button onClick={() => setActivePage('terms')} className="hover:text-zinc-900 transition-colors">Terms of Service</button>
            <button onClick={() => setActivePage('disclaimer')} className="hover:text-zinc-900 transition-colors">Disclaimer</button>
            <button onClick={() => setActivePage('pricing')} className="hover:text-zinc-900 transition-colors">Pricing</button>
            <button onClick={() => setActivePage('contact')} className="hover:text-zinc-900 transition-colors">Contact Us</button>
          </div>
          <div className="space-y-4">
            <p className="text-sm max-w-2xl mx-auto leading-relaxed">
              &copy; {new Date().getFullYear()} {data.hero?.headline || domainName}. {username && `Created by ${username}.`} All rights reserved. 
            </p>
          </div>

          {/* Silent Referral Badge */}
          {!isEditing && (
            <div className="pt-4">
              <a 
                href={`https://rizzosai.com/?ref=${referrer || username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 rounded-full text-[10px] font-bold text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 transition-all shadow-sm group"
              >
                Powered by Rizzos AI
                <Wand2 className="w-3 h-3 text-red-500 group-hover:scale-110 transition-transform" />
              </a>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

function CustomLoader(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

