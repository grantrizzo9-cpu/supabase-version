import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { Box, Zap, Layers, Shield, BarChart3, Headphones, ArrowRight, CheckCircle2, Star, ChevronDown, Sparkles, Globe, Mail, Send, Check, Coins, Rocket, Target, ShieldCheck, Bitcoin, AlertCircle, DollarSign, TrendingUp, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import Footer from '../components/Footer';
import DashboardPreview from '../components/DashboardPreview';
import SEO from '../components/SEO';
import { useAffiliateLink } from '../hooks/useAffiliateLink';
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
  const [affiliateData, setAffiliateData] = useState<any>(null);

  const authLink = useAffiliateLink('/auth');
  const signupLink = useAffiliateLink('/signup');
  const pricingLink = useAffiliateLink('/pricing');
  const contactLink = useAffiliateLink('/contact');

  useEffect(() => {
    if (auth.currentUser) {
      const unsubscribe = onSnapshot(doc(db, 'affiliateProfiles', auth.currentUser.uid), (snapshot) => {
        if (snapshot.exists()) {
          setAffiliateData(snapshot.data());
        }
      });
      return () => unsubscribe();
    }
  }, [auth.currentUser]);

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
      // 1. Call the lead subscription API (sends the niche site guide and handles rotator)
      await fetch('/api/leads/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email, 
          name,
          referrer: activeRef
        })
      });

      // 2. Also call the Sender.net subscription API (adds to newsletter)
      try {
        await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name, referrer: activeRef })
        });
      } catch (e) {
        console.error('Sender.net subscription failed:', e);
      }

      setSubmitted(true);
      setEmail('');
      setName('');
      
      // 4. Redirect to the Crypto Guide as requested
      setTimeout(() => {
        navigate('/crypto-guide');
      }, 1500);
    } catch (err) {
      console.error("Error submitting lead:", err);
      alert("Failed to process request. Please try again.");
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
        description="Rizzosai provides high-performance NVMe hosting, automated deployment, and an AI-powered content generator for modern affiliate entrepreneurs. Join our crypto affiliate program and build your empire today."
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
        {affiliateData && (
          <div className="mb-12 inline-flex items-center gap-4 px-8 py-4 bg-emerald-50 text-emerald-900 rounded-full border border-emerald-200">
            <DollarSign className="w-6 h-6 text-emerald-600" />
            <div className="text-left">
              <p className="text-[10px] uppercase tracking-widest font-bold text-emerald-700">Total Earned</p>
              <p className="text-2xl font-black">${affiliateData?.totalEarningsAud?.toFixed(2) || '0.00'}</p>
            </div>
          </div>
        )}
        <h1 className="font-display text-5xl lg:text-7xl leading-[0.9] uppercase tracking-tighter mb-6">
          Your AI-Powered <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-purple-500 to-blue-600">Business-in-a-Box</span>
        </h1>
        <p className="text-xl text-zinc-500 mb-12 max-w-2xl mx-auto font-light">
          The ultimate AI-powered agency platform. Generate professional websites, manage your downline, and earn high-ticket Bitcoin commissions—all from one turnkey system.
        </p>
        <div className="flex gap-4 justify-center">
          <Link 
            to={pricingLink}
            className="inline-block px-8 py-4 bg-zinc-900 text-white font-bold rounded-full hover:bg-zinc-800 transition-all"
          >
            Get Your Business-in-a-Box
          </Link>
          <a href="#features" className="px-8 py-4 bg-white text-zinc-900 font-bold rounded-full border border-zinc-200 hover:bg-zinc-50 transition-all">
            Learn More
          </a>
        </div>
      </main>

      {/* Features Grid */}
      <section id="features" className="py-24 px-8 bg-zinc-50">
        <div className="max-w-7xl mx-auto text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Infrastructure Built for Performance</h2>
          <p className="text-zinc-500">Everything you need to outpace the competition and maximize your ROI.</p>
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
            {submitted ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check size={32} />
                </div>
                <h4 className="text-xl font-bold">Success!</h4>
                <p className="text-zinc-500">Redirecting you to the guide...</p>
                <Link to="/crypto-guide" className="inline-block text-red-600 font-bold hover:underline">
                  Click here if not redirected
                </Link>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleLeadSubmit}>
                <input 
                  type="text" 
                  placeholder="First Name" 
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-zinc-200 focus:outline-none focus:border-red-500" 
                />
                <input 
                  type="email" 
                  placeholder="Email Address" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-zinc-200 focus:outline-none focus:border-red-500" 
                />
                <button 
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Processing...' : 'Download Now'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Crypto Advantage Section */}
      <section className="py-24 px-8 bg-zinc-900 text-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full bg-red-600/5 pointer-events-none" />
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center relative z-10">
          <div>
            <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500 text-white text-xs font-bold uppercase tracking-widest mb-6">
              The Bitcoin Advantage
            </span>
            <h2 className="text-4xl md:text-6xl font-bold mb-6 leading-tight uppercase tracking-tighter">
              Zero Restrictions. <br />
              <span className="text-orange-500">Instant Payouts.</span>
            </h2>
            <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
              We've cut out the banks and the red tape. By using Bitcoin, we offer you total financial freedom. No "pending" periods, no frozen accounts, and no limits on how much you can earn. Your cash is delivered straight to your wallet, globally, instantly.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <Shield className="text-orange-500 mb-4" size={24} />
                <h4 className="font-bold mb-2">Total Privacy</h4>
                <p className="text-sm text-zinc-500">Secure, anonymous transactions that keep your business your business.</p>
              </div>
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <Zap className="text-orange-500 mb-4" size={24} />
                <h4 className="font-bold mb-2">Global Access</h4>
                <p className="text-sm text-zinc-500">Get paid anywhere in the world without worrying about local banking restrictions.</p>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-orange-500/20 blur-[100px] rounded-full" />
            <div className="relative p-8 rounded-[40px] bg-zinc-800 border border-white/10 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center">
                    <Coins className="text-white w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Direct Payout</p>
                    <p className="text-xl font-black">BTC Settled</p>
                  </div>
                </div>
                <div className="px-3 py-1 bg-emerald-500/20 text-emerald-500 rounded-full text-[10px] font-bold uppercase tracking-widest">
                  Confirmed
                </div>
              </div>
              <div className="space-y-4">
                <div className="h-4 w-full bg-white/5 rounded" />
                <div className="h-4 w-2/3 bg-white/5 rounded" />
                <div className="pt-4 border-t border-white/10">
                  <p className="text-sm text-zinc-400 mb-2">Transaction Hash</p>
                  <p className="text-[10px] font-mono text-orange-500 break-all">0x7f8e9a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partnership Section */}
      <section className="py-24 px-8 bg-white border-t border-zinc-100">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center">
            <h2 className="text-4xl font-bold mb-6">The Partnership Imperative</h2>
            <p className="text-zinc-500 text-lg leading-relaxed">
              Your success in this ecosystem is directly tied to the people you partner with. The more hungry, driven individuals you know, the faster this scales. Do not underestimate the power of your network.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-8 bg-zinc-50 rounded-3xl border border-zinc-100">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <CheckCircle2 className="text-emerald-500" /> Automated Payments
              </h3>
              <p className="text-zinc-600 leading-relaxed mb-6">
                Forget manual tracking and awkward reminders. We've introduced <strong>Automated Wallet Payments</strong> directly in your dashboard.
              </p>
              <p className="text-zinc-600 leading-relaxed">
                Simply set up a daily payment schedule in your dashboard, and our payment bot will handle the rest. It ensures your account stays active and your commissions keep flowing without you having to chase anyone down. <strong>Set it up once, and never miss a payment again.</strong>
              </p>
            </div>

            <div className="p-8 bg-zinc-900 text-white rounded-3xl">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <AlertCircle className="text-red-500" /> Create Urgency
              </h3>
              <p className="text-zinc-300 leading-relaxed mb-6">
                This is a high-stakes environment. While automated payments handle the heavy lifting, your network's activity is still key.
              </p>
              <p className="text-zinc-300 leading-relaxed">
                Don't leave money on the table. Build your network, manage your partners, and secure your income by ensuring everyone is set up for success with automated payments. <strong>The faster you scale, the faster you win.</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Profit Mode & Trust */}
      <section className="py-24 px-8 bg-zinc-50 border-t border-zinc-100">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-12">
          <div className="p-8 bg-white rounded-3xl border border-zinc-100 shadow-sm">
            <h3 className="text-xl font-bold mb-4 text-emerald-600">Join in the First Month: Activate Profit Mode</h3>
            <p className="text-zinc-600 leading-relaxed mb-4">
              Join within the first month of our launch and automatically enter "Profit Mode." Once the system gets you your first 2 referrers at the level you choose, you'll see how many people simply cannot say no to this offer.
            </p>
            <p className="text-zinc-600 leading-relaxed mb-4">
              <strong>Bonus:</strong> You don't get charged for the system helping you get your first referrer. It's on us to prove the concept to you.
            </p>
            <p className="text-zinc-600 leading-relaxed">
              <strong>Bitcoin is not scary!</strong> If you can read, you can follow our simple steps. <Link to="/crypto-guide" className="text-red-600 font-bold hover:underline">Read our guide here</Link> to learn how to get started. You'll need a verified account on an exchange like CoinSpot to withdraw your Bitcoin from your wallet.
            </p>
          </div>
          <div className="p-8 bg-white rounded-3xl border border-zinc-100 shadow-sm">
            <h3 className="text-xl font-bold mb-4 text-zinc-900">Built for the Long Haul</h3>
            <p className="text-zinc-600 leading-relaxed">
              Unlike "fly-by-night" Bitcoin mining sites that disappear overnight, Rizzosai is designed to be permanent. We are in this for the long haul. Our infrastructure is built to last forever, with a robust succession plan that ensures admin rights are always maintained, even if something happens to the original team. Your business and your assets are safe here.
            </p>
          </div>
        </div>
      </section>

      {/* Commission Structure */}
      <section className="py-24 px-8 bg-white border-t border-zinc-100">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Our Commission Structure</h2>
          <div className="p-8 bg-blue-50 border border-blue-100 rounded-3xl inline-block text-left">
            <h3 className="text-lg font-bold text-blue-900 mb-2">Generous Partner Program</h3>
            <p className="text-sm text-blue-700 leading-relaxed text-center">
              Now even simpler: No more pass-up rules. You keep your second referral and everything after. 
              We pay out 70% recurring commission on your first 12 referrals, and it automatically jumps 
              to 80% for everything after that. True high-ticket rewards for your performance.
            </p>
          </div>
        </div>
      </section>

      {/* Franchise Takeover Guide */}
      <section className="py-24 px-8 bg-zinc-900 text-white border-t border-zinc-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-widest mb-6">
              Franchise Owners Only
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 uppercase tracking-tighter">
              Own Your Own AI SaaS: <br />
              <span className="text-blue-500">The Admin Takeover</span>
            </h2>
            <p className="text-zinc-400 text-lg max-w-3xl mx-auto leading-relaxed">
              This Franchise offer is only available for one month. You take over full admin rights, and you keep 90% of all revenue generated. I take a 10% cut of everything that goes through your system. You keep the system forever, as long as you maintain your daily admin fee.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <h3 className="text-2xl font-bold mb-6">How to Take Over Admin Rights</h3>
              
              <div className="flex gap-6">
                <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-xl">1</div>
                <div>
                  <h4 className="text-xl font-bold mb-2">Subscribe & Maintain</h4>
                  <p className="text-zinc-400 leading-relaxed">Sign up for the Franchise tier. You must keep your daily payment active. This covers your daily admin fees, server costs, and AI API usage.</p>
                </div>
              </div>

              <div className="flex gap-6">
                <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-xl">2</div>
                <div>
                  <h4 className="text-xl font-bold mb-2">System Handover</h4>
                  <p className="text-zinc-400 leading-relaxed">We deploy a dedicated, white-labeled instance of the entire platform to your custom domain. It is your brand, your users, your data.</p>
                </div>
              </div>

              <div className="flex gap-6">
                <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-xl">3</div>
                <div>
                  <h4 className="text-xl font-bold mb-2">Admin Assignment</h4>
                  <p className="text-zinc-400 leading-relaxed">Your email address is hardcoded into the system's core environment variables. This instantly grants you full, unrestricted access to the Admin Control Center.</p>
                </div>
              </div>

              <div className="flex gap-6">
                <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-xl">4</div>
                <div>
                  <h4 className="text-xl font-bold mb-2">The 90/10 Split</h4>
                  <p className="text-zinc-400 leading-relaxed">Your payment gateway is connected. The system automatically routes 90% of all sales directly to your wallet, and 10% to the master node. No manual accounting required.</p>
                </div>
              </div>
            </div>

            <div className="bg-zinc-800 p-10 rounded-[40px] border border-white/10 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <ShieldCheck size={160} />
              </div>
              <h3 className="text-2xl font-bold mb-6 text-white">The Franchise Agreement</h3>
              <div className="space-y-6">
                <div className="p-6 bg-black/30 rounded-2xl border border-white/5">
                  <div className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-2">Your Cut</div>
                  <div className="text-4xl font-black text-white">90%</div>
                  <p className="text-zinc-500 text-sm mt-2">Of all revenue generated through your platform.</p>
                </div>
                <div className="p-6 bg-black/30 rounded-2xl border border-white/5">
                  <div className="text-zinc-400 text-sm font-bold uppercase tracking-widest mb-2">Master Node Cut</div>
                  <div className="text-4xl font-black text-white">10%</div>
                  <p className="text-zinc-500 text-sm mt-2">Automated routing to the original creator.</p>
                </div>
                <div className="p-6 bg-red-500/10 rounded-2xl border border-red-500/20">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="text-red-500 flex-shrink-0 mt-1" size={20} />
                    <div>
                      <h4 className="font-bold text-red-500 mb-1">The Golden Rule</h4>
                      <p className="text-sm text-red-200/70">You get to keep the system as long as you keep your one payment left on here. If your daily admin fee fails, your admin rights are temporarily suspended until paid.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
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
            <h2 className="text-4xl font-bold mb-6">Rizzos AI: Your Unfair Advantage</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed">Content velocity is your competitive edge. Rizzos AI isn't just a tool; it's your secret weapon. Generate high-converting blog posts, captivating ad copy, and even video scripts in minutes. Create entire niche websites with a few clicks. Stop writing, start scaling.</p>
            <Link to={signupLink} className="text-red-600 font-bold hover:text-red-700">Experience Rizzos AI →</Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-8 text-center">
        <h2 className="text-3xl font-bold mb-4">The Path to Dominance</h2>
        <p className="text-zinc-500 mb-16">In just three easy steps, you can launch a high-performance asset that outpaces the competition.</p>
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-12">
          {[
            { step: "1", title: "Deploy Infrastructure", desc: "Choose your plan and use our automated tools to instantly launch a professional, high-speed website on enterprise NVMe hosting." },
            { step: "2", title: "Generate Content", desc: "Leverage Rizzos AI to create SEO-optimized blogs, ad copy, and niche sites. Build your content velocity and establish authority." },
            { step: "3", title: "Scale Your Empire", desc: "Use our high-performance ecosystem to attract traffic, convert visitors, and grow your recurring revenue without technical friction." }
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

      {/* Trust & Guarantee Section */}
      <section className="py-24 px-6 bg-zinc-50 border-y border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-widest mb-6">
                <ShieldCheck size={16} />
                <span>Zero Risk. Total Confidence.</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
                Our 14-Day <br />
                <span className="text-emerald-600">Money Back Guarantee.</span>
              </h2>
              <p className="text-lg text-zinc-600 leading-relaxed mb-8">
                We are so confident in the power of our AI infrastructure and automated referral system that we offer a full refund if you're not happy. 
                My system is built to succeed—I've removed the risk so you can focus on building your empire. 
                We don't expect any complaints because the system is designed to be fail-proof.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to={signupLink} className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-full hover:bg-red-600 transition-all">
                  Get Started Risk-Free
                </Link>
              </div>
            </div>
            <div className="bg-white p-10 rounded-[40px] border border-zinc-200 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Bitcoin size={120} className="text-orange-500" />
              </div>
              <h3 className="text-2xl font-bold mb-4">New to Bitcoin?</h3>
              <p className="text-zinc-500 leading-relaxed mb-6">
                Don't worry, it's not scary! Bitcoin is the future of global payments, and we make it incredibly simple. 
                Once you sign up for a free account, you'll get our <strong>exclusive beginner's guide</strong> that shows you exactly how to buy and use Bitcoin in minutes.
              </p>
              <ul className="space-y-4">
                {[
                  "Comprehensive written guides",
                  "Trusted exchange recommendations",
                  "Zero-fee buying strategies",
                  "Instant daily payout setup"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm font-bold text-zinc-700">
                    <CheckCircle2 size={18} className="text-emerald-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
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

      <DashboardPreview />

      {/* Final CTA */}
      <section className="py-24 px-8 text-center bg-zinc-50">
        <h2 className="text-5xl font-bold mb-8">Ready to Scale Your Profits?</h2>
        <p className="text-xl text-zinc-500 mb-12 max-w-xl mx-auto">Join the elite circle of entrepreneurs building their businesses on Rizzosai. No fluff. Just pure performance.</p>
        <button
          onClick={() => {
            if (auth.currentUser) {
              navigate('/pricing');
            } else {
              navigate(signupLink);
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
