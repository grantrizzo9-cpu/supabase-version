import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Globe, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  ShieldCheck, 
  Server, 
  TrendingUp, 
  Headphones,
  Mail,
  ChevronDown,
  Download
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Footer from '../components/Footer';
import { useAffiliateLink } from '../hooks/useAffiliateLink';
import { FAQS } from '../constants/faq';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { saveAs } from 'file-saver';
import { generateGuide } from '../utils/guideGenerator';

export default function Home() {
  useEffect(() => {
    console.log('Home component mounted');
  }, []);

  const [searchParams] = useSearchParams();
  const [activeFaqs, setActiveFaqs] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [email, setEmail] = useState('');
  const authLink = useAffiliateLink('/auth?mode=signup');
  const pricingLink = useAffiliateLink('/pricing');
  const blogLink = useAffiliateLink('/blog');
  const homeLink = useAffiliateLink('/');

  const handleLeadCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus('loading');
    try {
      const referrer = searchParams.get('ref') || localStorage.getItem('affiliateRef');
      
      // Save to Firestore (Platform leads)
      await addDoc(collection(db, 'leads'), {
        email,
        referrer: referrer || 'none',
        ownerId: 'platform', // Mark as platform lead
        source: 'home_lead_capture',
        createdAt: serverTimestamp()
      });

      // Generate and download guide
      const guideContent = generateGuide(referrer);
      const blob = new Blob([guideContent], { type: 'text/plain;charset=utf-8' });
      saveAs(blob, 'Rizzosai_Affiliate_Blueprint.txt');

      setStatus('success');
      setEmail('');
    } catch (error) {
      console.error('Lead capture error:', error);
      setStatus('error');
      setErrorMessage('Something went wrong. Please try again.');
    }
  };

  const toggleFaq = (index: number) => {
    setActiveFaqs(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index) 
        : [...prev, index]
    );
  };

  const faqs = FAQS.map(faq => ({
    q: faq.q.replace(/\[DOMAIN\]/g, 'Rizzosai'),
    a: faq.a.replace(/\[DOMAIN\]/g, 'Rizzosai')
  }));

  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-red-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to={homeLink} className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            Rizzosai
          </Link>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-500">
            <Link to={pricingLink} className="hover:text-zinc-900 transition-colors">Pricing</Link>
            <Link to={blogLink} className="hover:text-zinc-900 transition-colors">Blog</Link>
            {/* Dashboard link for logged-in users */}
            {/* Note: This is a simplified check, assuming auth state is available */}
            <Link to="/dashboard" className="hover:text-zinc-900 transition-colors">Dashboard</Link>
            <Link to={authLink} className="px-5 py-2.5 bg-zinc-900 text-white rounded-full hover:bg-zinc-800 transition-colors">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-24 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-red-500/5 blur-[120px] rounded-full opacity-50" />
        </div>
        
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-6xl md:text-8xl font-bold tracking-tight mb-8 leading-[0.9]">
              Launch Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">AI-Powered Website Today</span>
            </h1>
            <p className="text-xl text-zinc-600 mb-12 max-w-2xl mx-auto leading-relaxed">
              Get started with high-speed hosting and a suite of AI tools to build and grow your online presence.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to={authLink} className="w-full sm:w-auto px-8 py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 group">
                Get Started <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="#features" className="w-full sm:w-auto px-8 py-4 bg-white text-zinc-900 font-bold rounded-2xl border border-zinc-200 hover:bg-zinc-50 transition-all">
                Learn More
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 px-6 border-t border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight mb-4">Features to Power Your Success</h2>
            <p className="text-zinc-500 text-lg">An integrated platform to build, launch, and scale your online projects.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100 hover:border-red-500/30 transition-all group">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <Server className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">NVMe Edge Hosting</h3>
              <p className="text-zinc-600 leading-relaxed">Deliver a blazing-fast user experience with our enterprise-grade NVMe storage and global edge network, boosting your SEO and conversion rates.</p>
            </div>
            <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100 hover:border-red-500/30 transition-all group">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">AI Content Studio</h3>
              <p className="text-zinc-600 leading-relaxed">Go from idea to published content in minutes. Generate SEO-optimized blogs, marketing ads, and even entire websites with our powerful AI.</p>
            </div>
            <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100 hover:border-red-500/30 transition-all group">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <Globe className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Automated Deployment</h3>
              <p className="text-zinc-600 leading-relaxed">Launch your websites in seconds. Our system handles domain registration, DNS configuration, and SSL certificates automatically.</p>
            </div>
            <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100 hover:border-red-500/30 transition-all group">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Managed Security</h3>
              <p className="text-zinc-600 leading-relaxed">Enjoy peace of mind with proactive threat monitoring, free SSL certificates, and automated backups on our secure infrastructure.</p>
            </div>
            <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100 hover:border-red-500/30 transition-all group">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Built to Scale</h3>
              <p className="text-zinc-600 leading-relaxed">From a single landing page to a high-traffic e-commerce store, our infrastructure is built to handle your growth without skipping a beat.</p>
            </div>
            <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100 hover:border-red-500/30 transition-all group">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <Headphones className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">24/7 Expert Support</h3>
              <p className="text-zinc-600 leading-relaxed">Our dedicated support team is always available to help you with any technical questions or issues, ensuring your site stays online.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Free Gift Section */}
      <section className="py-24 px-6 bg-zinc-900 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-red-600/10 blur-[120px] rounded-full translate-x-1/2" />
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
          <div>
            <span className="inline-block px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-widest mb-6">
              Free Gift
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Build a High-Traffic Niche Site</h2>
            <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
              Want to build a successful online business? Download our free guide, "The 5-Step Guide to Building a High-Traffic Niche Site," and learn the exact strategies to dominate your niche.
            </p>
            <ul className="space-y-4 mb-10">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                <span><strong className="text-white">Find Profitable Niches:</strong> Discover how to identify markets with passionate buyers and low competition.</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                <span><strong className="text-white">Automate Content Creation:</strong> Learn to use AI to generate high-quality content that attracts organic traffic.</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                <span><strong className="text-white">Master SEO to Drive Traffic:</strong> Understand the fundamentals of SEO to build a sustainable, long-term source of free traffic.</span>
              </li>
            </ul>
          </div>
          <div className="bg-white p-10 rounded-3xl text-zinc-900 shadow-2xl">
            <h3 className="text-2xl font-bold mb-2">Get The Free Guide</h3>
            <p className="text-zinc-500 mb-8">Enter your details below to get "The 5-Step Guide to Building a High-Traffic Niche Site" delivered to your inbox instantly.</p>
            
            {status === 'success' ? (
              <div className="p-8 text-center space-y-6 bg-green-50 rounded-3xl border border-green-100 shadow-inner">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10 text-green-600" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-2xl font-bold text-green-900">Your Guide is Ready!</h4>
                  <p className="text-green-700">
                    Thank you for subscribing. We've captured your details and your free guide is now available for download.
                  </p>
                  <p className="text-green-600 text-sm font-medium animate-pulse">
                    Redirecting you to your guide in a few seconds...
                  </p>
                </div>
                
                <div className="flex flex-col gap-3">
                  <a 
                    href="https://rizzosai.com/guides/niche-site-guide.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-green-600 text-white font-bold rounded-2xl hover:bg-green-700 transition-all shadow-lg shadow-green-600/20 group"
                  >
                    <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
                    Download Your Free Guide
                  </a>
                  
                  <button 
                    onClick={() => setStatus('idle')}
                    className="text-sm font-medium text-green-600 hover:text-green-700 transition-colors"
                  >
                    Send to another email
                  </button>
                </div>
              </div>
            ) : (
              <form 
                id="guide-form"
                name="guide-form"
                className="space-y-4" 
                onSubmit={async (e) => {
                  e.preventDefault();
                  setStatus('loading');
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const email = formData.get('email') as string;
                  let referrer = 'none';
                  try {
                    referrer = localStorage.getItem('affiliateRef') || 'none';
                  } catch (e) {
                    console.warn('LocalStorage access denied in form:', e);
                  }
                  
                  try {
                    const res = await fetch('/api/leads/subscribe', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name, email, referrer }),
                    });
                    if (res.ok) {
                      setStatus('success');
                      (e.target as HTMLFormElement).reset();
                      
                      // Automatically redirect to the guide after 3 seconds
                      setTimeout(() => {
                        window.location.href = 'https://rizzosai.com/guides/niche-site-guide.pdf';
                      }, 3000);
                    } else {
                      const data = await res.json();
                      setStatus('error');
                      setErrorMessage(data.details || 'Something went wrong. Please try again.');
                    }
                  } catch (err) {
                    console.error(err);
                    setStatus('error');
                    setErrorMessage('Error connecting to server. Please check your internet connection.');
                  }
                }}
              >
                {status === 'error' && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm font-medium">
                    {errorMessage}
                  </div>
                )}
                <div>
                  <label htmlFor="guide-name" className="block text-sm font-bold mb-2">First Name</label>
                  <input 
                    id="guide-name"
                    name="name"
                    type="text" 
                    autoComplete="given-name"
                    placeholder="Your Name" 
                    required
                    disabled={status === 'loading'}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50" 
                  />
                </div>
                <div>
                  <label htmlFor="guide-email" className="block text-sm font-bold mb-2">Email Address</label>
                  <input 
                    id="guide-email"
                    name="email"
                    type="email" 
                    autoComplete="email"
                    placeholder="you@example.com" 
                    required
                    disabled={status === 'loading'}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50" 
                  />
                </div>
                <button 
                  type="submit"
                  disabled={status === 'loading'}
                  className="w-full py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {status === 'loading' ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                  ) : (
                    <>Download Now <Mail className="w-5 h-5" /></>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-24 px-6 bg-zinc-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight mb-4">How it Works</h2>
            <p className="text-zinc-500 text-lg">In just three easy steps, you can be on your way to building a valuable online asset.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-3xl font-bold text-red-600 mx-auto mb-8">1</div>
              <h3 className="text-xl font-bold mb-4">Build Your Website</h3>
              <p className="text-zinc-600">Choose your plan and use our AI tools to instantly launch a professional, high-speed website for your brand or project.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-3xl font-bold text-red-600 mx-auto mb-8">2</div>
              <h3 className="text-xl font-bold mb-4">Experience the Value</h3>
              <p className="text-zinc-600">Use our platform's powerful AI content studio and fast NVMe hosting to grow your online presence and see the results for yourself.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-3xl font-bold text-red-600 mx-auto mb-8">3</div>
              <h3 className="text-xl font-bold mb-4">Grow Your Audience</h3>
              <p className="text-zinc-600">Leverage your high-performance site and AI content tools to attract visitors, build a community, and establish your brand online.</p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Content Studio Detail */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1">
            <img 
              src="https://picsum.photos/seed/ai-interface/800/600" 
              alt="Integrated AI Content Studio" 
              className="rounded-3xl shadow-2xl border border-zinc-100"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="order-1 lg:order-2">
            <h2 className="text-4xl font-bold mb-6">AI Content Studio</h2>
            <p className="text-zinc-600 text-lg mb-8 leading-relaxed">
              Stop wrestling with content creation. Our built-in AI studio is your secret weapon. Generate high-quality blog posts, captivating ad copy, and even video scripts in minutes. Create entire niche websites with a few clicks. Our AI tools give you the content velocity you need to dominate any niche.
            </p>
            <Link to={authLink} className="inline-flex items-center gap-2 text-red-600 font-bold hover:gap-3 transition-all">
              Try the AI Studio <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-zinc-50 border-y border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight mb-4">What Our Users Say</h2>
            <p className="text-zinc-500 text-lg">Here's what our customers are saying about the platform.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                quote: "The speed increase was immediate and noticeable. Our Core Web Vitals scores went from red to green overnight. Incredible platform.",
                author: "Alex Johnson",
                role: "E-commerce Store Owner",
                img: "https://i.pravatar.cc/150?u=alex"
              },
              {
                quote: "The AI Content Studio is a game-changer. I can generate a week's worth of high-quality blog content in a single afternoon. It's like having a team of writers.",
                author: "Samantha Lee",
                role: "Content Creator",
                img: "https://i.pravatar.cc/150?u=samantha"
              },
              {
                quote: "As a developer, I appreciate the clean infrastructure and automated deployments. I can launch client sites in minutes, not hours. Highly recommended.",
                author: "David Chen",
                role: "Freelance Web Developer",
                img: "https://i.pravatar.cc/150?u=david"
              }
            ].map((t, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl border border-zinc-100 shadow-sm">
                <p className="text-zinc-600 italic mb-8 leading-relaxed">"{t.quote}"</p>
                <div className="flex items-center gap-4">
                  <img src={t.img} alt={t.author} className="w-12 h-12 rounded-full" referrerPolicy="no-referrer" />
                  <div>
                    <h4 className="font-bold">{t.author}</h4>
                    <p className="text-zinc-400 text-xs">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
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
              <div key={i} className="py-2">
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
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto bg-zinc-900 rounded-[40px] p-12 md:p-20 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-red-600/10 blur-[100px] rounded-full" />
          <div className="relative z-10">
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">Ready to Launch Your Next Big Idea?</h2>
            <p className="text-zinc-400 text-xl mb-12 max-w-2xl mx-auto">
              Join the most valuable hosting platform in the industry and start your journey to building a powerful online presence.
            </p>
            <Link to={authLink} className="inline-flex items-center gap-2 px-10 py-5 bg-white text-zinc-900 font-bold rounded-2xl hover:bg-zinc-100 transition-all">
              Get Started Now <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Lead Capture Section */}
      <section className="py-24 px-6 bg-zinc-50 border-y border-zinc-100">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-600 rounded-full text-sm font-bold mb-8">
            <Sparkles className="w-4 h-4" /> Free Download
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Get the Ultimate AI Affiliate Blueprint</h2>
          <p className="text-zinc-600 text-lg mb-12 max-w-2xl mx-auto">
            Enter your email below to instantly download our exclusive guide on how to build a 6-figure affiliate business using AI and Rizzosai's high-performance infrastructure.
          </p>
          
          <form 
            id="lead-capture-form"
            name="lead-capture-form"
            onSubmit={handleLeadCapture} 
            className="max-w-md mx-auto"
          >
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <label htmlFor="lead-email" className="sr-only">Email Address</label>
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input 
                  id="lead-email"
                  name="email"
                  type="email" 
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email" 
                  className="w-full bg-white border border-zinc-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors"
                  required
                />
              </div>
              <button 
                type="submit"
                disabled={status === 'loading'}
                className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {status === 'loading' ? 'Processing...' : 'Download Guide'}
                <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
              </button>
            </div>
            {status === 'success' && (
              <p className="mt-4 text-emerald-600 font-medium flex items-center justify-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> Your guide is downloading! Check your downloads folder.
              </p>
            )}
            {status === 'error' && (
              <p className="mt-4 text-red-600 font-medium">{errorMessage}</p>
            )}
          </form>
        </div>
      </section>

      <Footer />

    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
