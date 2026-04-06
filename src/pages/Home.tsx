import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Box, Zap, Layers, Shield, BarChart3, Headphones, ArrowRight, CheckCircle2, Star, ChevronDown, Download, Sparkles, Globe, Mail, Search, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { useAffiliateLink } from '../hooks/useAffiliateLink';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { saveAs } from 'file-saver';
import { FAQS } from '../constants/faq';

const FeatureCard = ({ icon: Icon, title, description, index }: { icon: any, title: string, description: string, index: number }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1 }}
    className="p-10 bg-white border-r border-b border-zinc-100 group hover:bg-zinc-50 transition-all duration-500"
  >
    <div className="text-[10px] font-mono text-zinc-300 mb-8 uppercase tracking-widest">Module 0{index + 1}</div>
    <div className="w-12 h-12 text-zinc-900 group-hover:text-red-600 transition-colors mb-8">
      <Icon size={32} strokeWidth={1.5} />
    </div>
    <h3 className="font-display text-2xl mb-4 uppercase tracking-tight">{title}</h3>
    <p className="text-zinc-500 text-sm leading-relaxed font-light">{description}</p>
  </motion.div>
);

export default function Home() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeRef = searchParams.get('ref') || (typeof window !== 'undefined' ? localStorage.getItem('affiliateRef') : null);
  
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [activeFaqs, setActiveFaqs] = useState<number[]>([]);

  useEffect(() => {
    if (window.location.hash === '#faq') {
      const element = document.getElementById('faq');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, []);

  const toggleFaq = (index: number) => {
    setActiveFaqs(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index) 
        : [...prev, index]
    );
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || submitting) return;

    setSubmitting(true);
    try {
      // Subscribe to Sender.net
      await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name })
      });

      // Also add to Firestore
      await addDoc(collection(db, 'leads'), {
        email,
        name,
        websiteId: 'main-site',
        ownerId: 'admin',
        source: window.location.href,
        createdAt: serverTimestamp()
      });
      setSubmitted(true);
      setEmail('');
      setName('');
    } catch (err) {
      console.error("Error submitting lead:", err);
      alert("Failed to subscribe. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen font-sans bg-white text-zinc-900 selection:bg-red-600 selection:text-white">
      <SEO 
        title="Professional Affiliate Infrastructure & Rizzos AI Content"
        description="Rizzosai provides high-performance NVMe hosting, automated deployment, and an AI-powered content generator for modern affiliate entrepreneurs. Build your empire today."
      />
      
      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-6 max-w-7xl mx-auto border-b border-zinc-100">
        <div className="flex items-center gap-2 font-display text-3xl tracking-tighter text-zinc-900">
          <Box className="text-red-600" />
          <span>RIZZOSAI</span>
        </div>
        <div className="hidden md:flex gap-8 text-[11px] font-bold uppercase tracking-widest text-zinc-400">
          <a href="#features" className="hover:text-red-600 transition">Infrastructure</a>
          <a href="#ai" className="hover:text-red-600 transition">Rizzos AI</a>
          <Link to={activeRef ? `/contact?ref=${activeRef}` : '/contact'} className="hover:text-red-600 transition">Contact</Link>
        </div>
        <button
          onClick={() => {
            if (auth.currentUser) {
              navigate('/dashboard');
            } else {
              navigate(activeRef ? `/auth?ref=${activeRef}&redirect=/dashboard` : '/auth?redirect=/dashboard');
            }
          }}
          className="px-6 py-2.5 bg-zinc-900 text-white text-[11px] font-bold uppercase tracking-widest rounded-full hover:bg-red-600 transition-all duration-300"
        >
          Access Infrastructure
        </button>
      </nav>

      {/* Hero Section - Editorial Split */}
      <main className="grid lg:grid-cols-2 min-h-[90vh] border-b border-zinc-100">
        <section className="p-8 lg:p-20 flex flex-col justify-center border-r border-zinc-100">
          <div className="mb-8 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-600 text-[10px] font-bold uppercase tracking-widest">
            <Sparkles size={12} /> The Future of Affiliate Marketing
          </div>
          <h1 className="font-display text-[15vw] lg:text-[100px] leading-[0.85] uppercase tracking-tighter mb-8">
            Professional <br />
            <span className="text-red-600">Infrastructure.</span>
          </h1>
          <p className="text-xl lg:text-2xl font-light text-zinc-500 mb-12 max-w-md leading-tight">
            Build, scale, and automate your digital assets. Rizzosai provides the enterprise-grade tools and high-performance hosting required for modern affiliate marketing.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => {
                if (auth.currentUser) {
                  navigate('/pricing');
                } else {
                  navigate(activeRef ? `/auth?mode=signup&ref=${activeRef}&redirect=/pricing` : '/auth?mode=signup&redirect=/pricing');
                }
              }}
              className="group relative px-10 py-5 bg-zinc-900 text-white font-display text-xl uppercase tracking-wider rounded-full overflow-hidden transition-all"
            >
              <span className="relative z-10 flex items-center gap-3">
                Launch Now <ArrowRight size={20} className="group-hover:translate-x-2 transition-transform" />
              </span>
              <div className="absolute inset-0 bg-red-600 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>
          </div>
        </section>

        <section className="bg-zinc-50 relative overflow-hidden flex items-center justify-center p-12">
          <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] pointer-events-none">
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          </div>
          
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1 }}
            className="relative z-10 w-full max-w-md aspect-square bg-white shadow-2xl rounded-[40px] border border-zinc-100 p-8 flex flex-col"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-zinc-200" />
                <div className="w-3 h-3 rounded-full bg-zinc-200" />
              </div>
              <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">System Active</div>
            </div>
            
            <div className="flex-1 space-y-6">
              <div className="h-4 bg-zinc-100 rounded-full w-3/4 animate-pulse" />
              <div className="h-4 bg-zinc-100 rounded-full w-1/2 animate-pulse" />
              <div className="grid grid-cols-2 gap-4 pt-8">
                <div className="h-24 bg-red-50 rounded-3xl border border-red-100 flex flex-col items-center justify-center gap-2">
                  <Globe size={20} className="text-red-600" />
                  <span className="text-[9px] font-bold uppercase tracking-widest text-red-600">Domain</span>
                </div>
                <div className="h-24 bg-zinc-50 rounded-3xl border border-zinc-100 flex flex-col items-center justify-center gap-2">
                  <Mail size={20} className="text-zinc-400" />
                  <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Emails</span>
                </div>
              </div>
              <div className="h-32 bg-zinc-900 rounded-3xl p-6 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-red-500 font-display text-3xl leading-none mb-1">99.9%</div>
                  <div className="text-[8px] text-zinc-500 uppercase tracking-widest">Uptime Guaranteed</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Floating Accents */}
          <div className="absolute bottom-20 right-20 w-32 h-32 border border-zinc-200 rounded-full animate-spin-slow pointer-events-none" />
          <div className="absolute top-20 left-20 w-20 h-20 border-t border-l border-zinc-200 pointer-events-none" />
        </section>
      </main>

      {/* Marquee - Brutalist Accent */}
      <div className="bg-zinc-900 py-6 overflow-hidden border-b border-zinc-800">
        <div className="flex whitespace-nowrap animate-marquee">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="flex items-center gap-8 mx-8">
              <span className="text-red-600 font-display text-2xl uppercase tracking-widest italic">Empire Module 0{i % 6 + 1}</span>
              <span className="text-zinc-500 font-mono text-xs uppercase tracking-[0.3em]">System.Active.Rizz.Optimized</span>
              <div className="w-2 h-2 bg-red-600 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Features Grid - Visible Structure */}
      <section id="features" className="grid md:grid-cols-2 lg:grid-cols-3 border-b border-zinc-100">
        <FeatureCard 
          index={0} 
          icon={Zap} 
          title="NVMe Edge Hosting" 
          description="Leverage enterprise-grade NVMe storage and global edge nodes. Our infrastructure is optimized for sub-second load times, ensuring your landing pages convert at peak efficiency." 
        />
        <FeatureCard 
          index={1} 
          icon={Sparkles} 
          title="Rizzos AI Content" 
          description="Access advanced generative AI models to produce SEO-optimized blog posts, high-converting ad copy, and full-scale website content. Scale your marketing without the overhead." 
        />
        <FeatureCard 
          index={2} 
          icon={Layers} 
          title="Automated Deployment" 
          description="Deploy complex affiliate infrastructures with a single click. We automate DNS management, SSL provisioning, and server configuration so you can focus on strategy." 
        />
        <FeatureCard 
          index={3} 
          icon={Shield} 
          title="Enterprise Security" 
          description="Protect your digital assets with managed threat monitoring, automated daily backups, and DDoS mitigation. Your business infrastructure is secured by industry-leading protocols." 
        />
        <FeatureCard 
          index={4} 
          icon={BarChart3} 
          title="Elastic Scaling" 
          description="Our platform dynamically adjusts to your traffic needs. Whether you're running a small test or a massive global campaign, Rizzosai scales resources in real-time." 
        />
        <FeatureCard 
          index={5} 
          icon={Headphones} 
          title="Technical Support" 
          description="Get 24/7 access to our specialized technical team. We provide expert guidance on infrastructure optimization, domain management, and platform integration." 
        />
      </section>

      {/* How It Works - The Ecosystem */}
      <section className="py-24 px-8 bg-zinc-50 border-b border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16">
            <h2 className="font-display text-5xl lg:text-7xl uppercase tracking-tighter mb-4">The Ecosystem</h2>
            <p className="text-zinc-500 max-w-xl font-light">A unified infrastructure designed to handle the entire lifecycle of a modern affiliate business.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-12">
            {[
              { 
                step: "01", 
                title: "Provision", 
                desc: "Instantly spin up high-performance servers and connect your domains. Our automated system handles the technical heavy lifting." 
              },
              { 
                step: "02", 
                title: "Generate", 
                desc: "Use Rizzos AI to build out your content strategy. From niche research to full-length articles, our AI is trained for conversion." 
              },
              { 
                step: "03", 
                title: "Optimize", 
                desc: "Monitor performance with integrated analytics and use our edge tools to squeeze every millisecond of performance out of your sites." 
              }
            ].map((item, i) => (
              <div key={i} className="space-y-6">
                <div className="text-4xl font-display text-red-600">{item.step}</div>
                <h4 className="text-xl font-bold uppercase tracking-tight">{item.title}</h4>
                <p className="text-zinc-500 text-sm leading-relaxed font-light">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-24 px-8 border-b border-zinc-100">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-20 items-center">
          <div>
            <h2 className="font-display text-5xl lg:text-7xl uppercase tracking-tighter mb-8">The Tech Stack</h2>
            <p className="text-zinc-500 font-light mb-12 leading-relaxed">
              We've built Rizzosai on a foundation of speed and reliability. Our stack is designed to handle millions of requests while maintaining sub-second response times.
            </p>
            <div className="grid grid-cols-2 gap-8">
              {[
                { label: "Storage", value: "NVMe Gen4" },
                { label: "Network", value: "Global Edge" },
                { label: "Security", value: "WAF + DDoS" },
                { label: "AI Engine", value: "Gemini 3.1" }
              ].map((stat, i) => (
                <div key={i} className="border-l-2 border-red-600 pl-6">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-400 mb-1">{stat.label}</div>
                  <div className="text-xl font-bold uppercase tracking-tight">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-zinc-900 rounded-[40px] p-12 text-white font-mono text-sm overflow-hidden relative">
            <div className="flex gap-2 mb-8">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-zinc-700" />
              <div className="w-3 h-3 rounded-full bg-zinc-700" />
            </div>
            <div className="space-y-2 opacity-80">
              <div className="text-red-500"># Initializing Rizzosai Infrastructure...</div>
              <div>{">"} Provisioning NVMe storage block... <span className="text-green-500">DONE</span></div>
              <div>{">"} Deploying Global Edge nodes... <span className="text-green-500">DONE</span></div>
              <div>{">"} Activating Rizzos AI Content... <span className="text-green-500">DONE</span></div>
              <div>{">"} Configuring SSL/TLS certificates... <span className="text-green-500">DONE</span></div>
              <div className="pt-4 text-zinc-500">// System ready for deployment</div>
            </div>
            {/* Decorative circles */}
            <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-red-600/10 rounded-full blur-3xl" />
          </div>
        </div>
      </section>

      {/* Split Content Section */}
      <section id="ai" className="grid lg:grid-cols-2 min-h-[70vh]">
        <div className="bg-zinc-900 p-12 lg:p-24 flex flex-col justify-center text-white">
          <h2 className="font-display text-6xl lg:text-8xl uppercase leading-[0.9] mb-8">
            The AI <br />
            <span className="text-red-600 italic serif lowercase font-normal">Sales Agent</span>
          </h2>
          <p className="text-zinc-400 text-lg font-light mb-12 max-w-md">
            Stop wrestling with content. Rizzos AI generates 20+ tailored follow-up emails, SEO articles, and video scripts in seconds.
          </p>
          <Link to={activeRef ? `/auth?ref=${activeRef}` : '/auth'} className="inline-flex items-center gap-4 text-sm font-bold uppercase tracking-widest hover:text-red-500 transition-colors">
            Explore Rizzos AI <ArrowRight size={16} />
          </Link>
        </div>
        <div className="p-12 lg:p-24 flex flex-col justify-center bg-white">
          <div className="space-y-12">
            {[
              { title: "Niche Dominance", desc: "Find profitable keywords and automate content creation to rank #1." },
              { title: "Lead Nurturing", desc: "20-day automated email sequences designed to convert strangers into fans." },
              { title: "Video Scripts", desc: "Professional scripts for TikTok, Reels, and YouTube to drive viral traffic." }
            ].map((item, i) => (
              <div key={i} className="flex gap-6">
                <div className="text-red-600 font-display text-3xl">0{i+1}</div>
                <div>
                  <h4 className="font-bold text-lg mb-2 uppercase tracking-tight">{item.title}</h4>
                  <p className="text-zinc-500 text-sm font-light leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials - Minimalist */}
      <section className="py-24 px-8 border-b border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-16">
            {[
              { quote: "The speed increase was immediate. Our scores went from red to green overnight. This isn't hosting; it's a performance engine.", name: "Alex Johnson", role: "Empire Builder" },
              { quote: "Rizzos AI is my secret weapon. I generate a month of content in an afternoon. It's like having a 10-person marketing team.", name: "Samantha Lee", role: "Affiliate Pro" },
              { quote: "Clean infrastructure, automated deployments, and absolute reliability. Rizzosai is the only platform I trust with my traffic.", name: "David Chen", role: "Growth Hacker" }
            ].map((t, i) => (
              <div key={i} className="relative">
                <Star className="text-red-600 mb-6" size={16} fill="currentColor" />
                <p className="text-xl font-serif italic text-zinc-800 mb-8 leading-relaxed">"{t.quote}"</p>
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">{t.name} — {t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 px-6 bg-white border-b border-zinc-100">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-16">
            <h2 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
            <button 
              onClick={() => {
                if (activeFaqs.length === FAQS.length) {
                  setActiveFaqs([]);
                } else {
                  setActiveFaqs(FAQS.map((_, i) => i));
                }
              }}
              className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
            >
              {activeFaqs.length === FAQS.length ? 'Collapse All' : 'Expand All'}
            </button>
          </div>
          <div className="divide-y divide-zinc-100 border-t border-zinc-100">
            {FAQS.map((faq, i) => (
              <div key={i} className="py-2">
                <button 
                  onClick={() => toggleFaq(i)}
                  className="w-full py-6 text-left flex items-center justify-between group transition-all"
                >
                  <span className="text-lg font-bold text-zinc-900 group-hover:text-red-600 transition-colors">
                    {faq.q}
                  </span>
                  <ChevronDown 
                    className={`w-5 h-5 text-zinc-400 transition-transform duration-300 ${activeFaqs.includes(i) ? "rotate-180 text-red-600" : ""}`} 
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

      {/* Final CTA - Brutalist */}
      <section className="py-32 px-8 text-center bg-zinc-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          className="max-w-4xl mx-auto"
        >
          <h2 className="font-display text-7xl lg:text-[120px] leading-[0.8] uppercase mb-12">
            Ready to <br />
            <span className="text-red-600">Scale?</span>
          </h2>
          <p className="text-xl text-zinc-500 mb-12 max-w-xl mx-auto font-light">
            Join the elite circle of entrepreneurs building their businesses on Rizzosai. No fluff. Just performance.
          </p>
          <button
            onClick={() => {
              if (auth.currentUser) {
                navigate('/pricing');
              } else {
                navigate(activeRef ? `/auth?mode=signup&ref=${activeRef}&redirect=/pricing` : '/auth?mode=signup&redirect=/pricing');
              }
            }}
            className="inline-block px-12 py-6 bg-zinc-900 text-white font-display text-2xl uppercase tracking-widest rounded-full hover:bg-red-600 transition-all shadow-2xl shadow-red-200"
          >
            Join Free
          </button>
        </motion.div>
      </section>

      {/* Earnings Disclaimer - PayPal Compliance */}
      <section className="py-12 px-8 bg-white border-t border-zinc-100">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-[10px] text-zinc-400 uppercase tracking-widest mb-4">Earnings Disclaimer</p>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl mx-auto">
            Rizzosai is a software platform designed to provide infrastructure and tools for affiliate marketing. We do not guarantee financial success or specific income levels. Any results mentioned are illustrative and depend on individual effort, market conditions, and external factors. By using this service, you acknowledge that your results may vary. Read our full <Link to="/disclaimer" className="underline hover:text-red-600">Earnings Disclaimer</Link> for more information.
          </p>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="py-24 px-8 bg-zinc-900 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Join Our Newsletter</h2>
          <p className="text-zinc-400 mb-10">Subscribe to get the latest updates and exclusive offers.</p>
          
          {submitted ? (
            <div className="bg-green-900/20 border border-green-800 p-8 rounded-3xl text-green-400">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-2">Thank you for subscribing!</h3>
              <p>You'll receive a welcome email shortly.</p>
            </div>
          ) : (
            <form className="max-w-md mx-auto space-y-4" onSubmit={handleLeadSubmit}>
              <input 
                type="text" 
                placeholder="Your Name" 
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={submitting}
                className="w-full px-6 py-4 rounded-full bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
              />
              <input 
                type="email" 
                placeholder="you@example.com" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                className="w-full px-6 py-4 rounded-full bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
              />
              <button 
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-red-600 text-white font-bold rounded-full hover:bg-red-700 transition-all flex items-center justify-center gap-2"
              >
                {submitting ? 'Subscribing...' : <>Subscribe <Send className="w-5 h-5" /></>}
              </button>
            </form>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
