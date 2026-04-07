import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Box, Zap, Layers, Shield, BarChart3, Headphones, ArrowRight, CheckCircle2, Star, ChevronDown, Sparkles, Globe, Mail, Send, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { useAffiliateLink } from '../hooks/useAffiliateLink';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { FAQS } from '../constants/faq';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Home() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeRef = searchParams.get('ref') || (typeof window !== 'undefined' ? localStorage.getItem('affiliateRef') : null);
  
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [activeFaqs, setActiveFaqs] = useState<number[]>([]);

  const authLink = useAffiliateLink('/auth');
  const pricingLink = useAffiliateLink('/pricing');
  const contactLink = useAffiliateLink('/contact');

  // ... (keep handleLeadSubmit and toggleFaq)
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
      await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name })
      });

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

  const plans = [
    { name: 'Starter', price: 10, credits: 150, desc: 'Basic access.', features: ['Website Builder', 'Basic AI Content'], cta: 'Get Started' },
    { name: 'Pro', price: 49, credits: 750, desc: 'Advanced access.', features: ['Website Builder', 'Hosting Access', 'Pro AI Tools', 'Lead Nurturing'], cta: 'Get Pro' },
    { name: 'Diamond', price: 99, credits: 1500, desc: 'Ultimate access.', features: ['Full AI Tools', 'Priority Support', 'Custom Domains'], cta: 'Get Diamond' }
  ];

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
          <Link to={contactLink} className="hover:text-red-600 transition">Contact</Link>
        </div>
        <button
          onClick={() => {
            if (auth.currentUser) {
              navigate('/dashboard');
            } else {
              navigate(authLink + (authLink.includes('?') ? '&' : '?') + 'redirect=/dashboard');
            }
          }}
          className="px-6 py-2.5 bg-zinc-900 text-white text-[11px] font-bold uppercase tracking-widest rounded-full hover:bg-red-600 transition-all duration-300"
        >
          Access Infrastructure
        </button>
      </nav>

      {/* Hero Section */}
      <main className="py-24 px-8 text-center border-b border-zinc-100">
        <h1 className="font-display text-5xl lg:text-7xl leading-[0.9] uppercase tracking-tighter mb-6">
          Launch Your <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-purple-500 to-blue-600">AI-Powered Website</span><br />
          Today
        </h1>
        <p className="text-xl text-zinc-500 mb-12 max-w-2xl mx-auto font-light">
          Get started with high-speed hosting and a suite of AI tools to build and grow your online presence.
        </p>
        <div className="flex gap-4 justify-center">
          <Link 
            to={pricingLink}
            className="inline-block px-8 py-4 bg-zinc-900 text-white font-bold rounded-full hover:bg-zinc-800 transition-all"
          >
            Get Started
          </Link>
          <button className="px-8 py-4 bg-white text-zinc-900 font-bold rounded-full border border-zinc-200 hover:bg-zinc-50 transition-all">
            Learn More
          </button>
        </div>
      </main>

      {/* Features Grid */}
      <section id="features" className="py-24 px-8 bg-zinc-50">
        <div className="max-w-7xl mx-auto text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Features to Power Your Success</h2>
          <p className="text-zinc-500">An integrated platform to build, launch, and scale your online projects.</p>
        </div>
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8">
          {[
            { icon: Zap, title: "NVMe Edge Hosting", desc: "Deliver a blazing-fast user experience with our enterprise-grade NVMe storage and global edge network, boosting your SEO and conversion rates." },
            { icon: Sparkles, title: "Rizzos AI", desc: "Go from idea to published content in minutes. Generate SEO-optimized blogs, marketing ads, and even entire websites with our powerful AI." },
            { icon: Layers, title: "Automated Deployment", desc: "Launch your websites in seconds. Our system handles domain registration, DNS configuration, and SSL certificates automatically." },
            { icon: Shield, title: "Managed Security", desc: "Enjoy peace of mind with proactive threat monitoring, free SSL certificates, and automated backups on our secure infrastructure." },
            { icon: BarChart3, title: "Built to Scale", desc: "From a single landing page to a high-traffic e-commerce store, our infrastructure is built to handle your growth without skipping a beat." },
            { icon: Headphones, title: "24/7 Expert Support", desc: "Our dedicated support team is always available to help you with any technical questions or issues, ensuring your site stays online." }
          ].map((feature, i) => (
            <div key={i} className="p-8 bg-white rounded-2xl border border-zinc-100 shadow-sm">
              <feature.icon className="text-red-600 mb-6" size={32} />
              <h3 className="text-xl font-bold mb-4">{feature.title}</h3>
              <p className="text-zinc-500 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Lead Magnet */}
      <section className="py-24 px-8 bg-zinc-900 text-white">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <span className="text-red-500 font-bold uppercase tracking-widest text-sm mb-4 block">Free Gift</span>
            <h2 className="text-5xl font-bold mb-6">Build a High-Traffic Niche Site</h2>
            <p className="text-zinc-400 mb-8 leading-relaxed">Want to build a successful online business? Download our free guide, "The 5-Step Guide to Building a High-Traffic Niche Site," and learn the exact strategies to dominate your niche.</p>
            <ul className="space-y-4">
              {['Find Profitable Niches', 'Automate Content Creation', 'Master SEO to Drive Traffic'].map((item, i) => (
                <li key={i} className="flex items-center gap-3"><Check className="text-red-500" /> {item}</li>
              ))}
            </ul>
          </div>
          <div className="bg-white p-8 rounded-3xl text-zinc-900">
            <h3 className="text-2xl font-bold mb-6">Get The Free Guide</h3>
            <form className="space-y-4">
              <input type="text" placeholder="First Name" className="w-full px-4 py-3 rounded-lg border border-zinc-200" />
              <input type="email" placeholder="Email Address" className="w-full px-4 py-3 rounded-lg border border-zinc-200" />
              <button className="w-full py-4 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all">Download Now</button>
            </form>
          </div>
        </div>
      </section>

      {/* Rizzos AI */}
      <section id="ai" className="py-24 px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <img
            src="https://picsum.photos/seed/ai-studio/800/600"
            alt="Rizzos AI Interface"
            className="w-full h-96 object-cover rounded-3xl shadow-lg"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          <div>
            <h2 className="text-4xl font-bold mb-6">Rizzos AI</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed">Stop wrestling with content. Our built-in Rizzos AI is your secret weapon. Generate high-quality blog posts, captivating ad copy, and even video scripts in minutes. Create entire niche websites with a few clicks. Our AI tools give you the content velocity you need to dominate any niche.</p>
            <Link to={authLink} className="text-red-600 font-bold hover:text-red-700">Try the Rizzos AI →</Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-8 text-center">
        <h2 className="text-3xl font-bold mb-4">How it Works</h2>
        <p className="text-zinc-500 mb-16">In just three easy steps, you can be on your way to building a valuable online asset.</p>
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-12">
          {[
            { step: "1", title: "Build Your Website", desc: "Choose your plan and use our AI tools to instantly launch a professional, high-speed website for your brand or project." },
            { step: "2", title: "Experience the Value", desc: "Use our platform's powerful AI content studio and fast NVMe hosting to grow your online presence and see the results for yourself." },
            { step: "3", title: "Grow Your Audience", desc: "Leverage your high-performance site and AI content tools to attract visitors, build a community, and establish your brand online." }
          ].map((item, i) => (
            <div key={i} className="space-y-4">
              <div className="w-12 h-12 bg-red-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-6">{item.step}</div>
              <h4 className="text-xl font-bold">{item.title}</h4>
              <p className="text-zinc-500 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-8 border-t border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">What Our Users Say</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { quote: "The speed increase was immediate. Our scores went from red to green overnight. This isn't hosting; it's a performance engine.", name: "Alex Johnson", role: "Empire Builder" },
              { quote: "Rizzos AI is my secret weapon. I generate a month of content in an afternoon. It's like having a 10-person marketing team.", name: "Samantha Lee", role: "Affiliate Pro" },
              { quote: "Clean infrastructure, automated deployments, and absolute reliability. Rizzosai is the only platform I trust with my traffic.", name: "David Chen", role: "Growth Hacker" }
            ].map((t, i) => (
              <div key={i} className="p-8 bg-zinc-50 rounded-2xl">
                <p className="text-zinc-600 italic mb-6">"{t.quote}"</p>
                <div className="font-bold">{t.name}</div>
                <div className="text-sm text-zinc-500">{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 px-6 bg-white border-t border-zinc-100">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">Frequently Asked Questions</h2>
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

      {/* Final CTA */}
      <section className="py-24 px-8 text-center bg-zinc-50">
        <h2 className="text-5xl font-bold mb-8">Ready to Launch Your Next Big Idea?</h2>
        <p className="text-xl text-zinc-500 mb-12 max-w-xl mx-auto">Join the elite circle of entrepreneurs building their businesses on Rizzosai. No fluff. Just performance.</p>
        <button
          onClick={() => {
            if (auth.currentUser) {
              navigate('/pricing');
            } else {
              navigate(authLink + (authLink.includes('?') ? '&' : '?') + 'mode=signup&redirect=/pricing');
            }
          }}
          className="px-10 py-5 bg-zinc-900 text-white font-bold rounded-full hover:bg-red-600 transition-all"
        >
          Get Started Now →
        </button>
      </section>


      <Footer />
    </div>
  );
}
