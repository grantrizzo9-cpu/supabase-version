import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowRight, 
  CheckCircle2, 
  Zap, 
  TrendingUp, 
  ShieldCheck,
  DollarSign,
  Users,
  Target,
  ArrowLeft,
  MousePointer2,
  Calendar,
  FileText,
  Image as ImageIcon,
  Video,
  Download,
  Monitor
} from 'lucide-react';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import VideoPlayer from '../components/VideoPlayer';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

export default function Affiliates() {
  const authLink = useAffiliateLink('/auth');
  const pricingLink = useAffiliateLink('/pricing');
  const blogLink = useAffiliateLink('/blog');
  const homeLink = useAffiliateLink('/');

  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-red-500/30">
      <SEO 
        title="Affiliate Program - Earn Up to 80% Recurring Commission"
        description="Join the Rizzosai Affiliate Program and earn industry-leading 70-80% recurring commissions. Promote high-performance hosting and AI tools to your audience."
        keywords="affiliate program, recurring commission, earn money online, Rizzosai affiliate, high-paying affiliate program"
      />
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to={homeLink} className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            Rizzosai
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-500">
            <Link to={homeLink} className="hover:text-zinc-900 transition-colors">Home</Link>
            <Link to={blogLink} className="hover:text-zinc-900 transition-colors">Blog</Link>
            <Link to={pricingLink} className="hover:text-zinc-900 transition-colors">Pricing</Link>
            <Link to={authLink} className="px-5 py-2.5 bg-zinc-900 text-white rounded-full hover:bg-zinc-800 transition-colors">Go to Dashboard</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-24 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-red-500/5 blur-[120px] rounded-full opacity-50" />
        </div>
        
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <Link to={homeLink} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
            <ArrowLeft className="w-5 h-5" /> Back to Home
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 leading-[1.1]">
              Build Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">Financial Freedom</span>
            </h1>
            <p className="text-xl text-zinc-600 mb-12 max-w-2xl mx-auto leading-relaxed">
              Partner with the industry's most powerful infrastructure. Join our crypto affiliate program for free and get paid directly in Bitcoin. With the fastest hosting and the best AI tools, this is the best and fairest affiliate program on the internet today. No banks, no delays, no limits.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to={authLink} className="w-full sm:w-auto px-8 py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 group">
                Sign Up for Free <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Commission Section */}
      <section className="py-24 px-6 border-t border-zinc-100 bg-zinc-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-bold mb-6">Generous Recurring Commissions</h2>
              <p className="text-zinc-600 text-lg mb-8 leading-relaxed">
                We believe in true partnerships. That's why we offer one of the most competitive commission structures in the industry. Your success is our success.
              </p>
              <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 rounded-2xl bg-red-500/10 text-red-600">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-bold">70% to 80% Recurring Commission</h3>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  Start at 70% recurring commission on every payment. Once you reach 12 active referrals, your commission automatically jumps to 80% for life. No caps, no limits.
                </p>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 to-blue-500/20 blur-3xl rounded-full opacity-30" />
              <div className="relative grid grid-cols-2 gap-4">
                <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm mt-8">
                  <DollarSign className="w-8 h-8 text-red-600 mb-4" />
                  <div className="text-3xl font-bold mb-1">80%</div>
                  <div className="text-sm text-zinc-500 uppercase tracking-wider font-bold">Max Commission</div>
                </div>
                <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
                  <Users className="w-8 h-8 text-blue-600 mb-4" />
                  <div className="text-3xl font-bold mb-1">Lifetime</div>
                  <div className="text-sm text-zinc-500 uppercase tracking-wider font-bold">Tracking</div>
                </div>
                <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm mt-8">
                  <Target className="w-8 h-8 text-purple-600 mb-4" />
                  <div className="text-3xl font-bold mb-1">High</div>
                  <div className="text-sm text-zinc-500 uppercase tracking-wider font-bold">Conversion</div>
                </div>
                <div className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm">
                  <ShieldCheck className="w-8 h-8 text-emerald-600 mb-4" />
                  <div className="text-3xl font-bold mb-1">Secure</div>
                  <div className="text-sm text-zinc-500 uppercase tracking-wider font-bold">Payments</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Silent Referral System Section */}
      <section className="py-24 px-6 border-t border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="order-2 lg:order-1 relative">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 blur-3xl rounded-full opacity-30" />
              <div className="relative p-8 rounded-[40px] bg-white border border-zinc-100 shadow-xl overflow-hidden">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-zinc-200" />
                  <div className="w-3 h-3 rounded-full bg-zinc-200" />
                </div>
                <div className="space-y-4">
                  <div className="h-8 w-1/3 bg-zinc-100 rounded-lg animate-pulse" />
                  <div className="h-32 w-full bg-zinc-50 rounded-2xl border border-zinc-100 flex items-center justify-center">
                    <p className="text-zinc-400 text-sm font-mono">Your AI Generated Content...</p>
                  </div>
                  <div className="flex justify-end">
                    <div className="px-3 py-1.5 rounded-full bg-zinc-900 text-[10px] text-white font-bold flex items-center gap-2">
                      Powered by Rizzos AI <Zap className="w-3 h-3 text-red-500 fill-red-500" />
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-4 -right-4 p-4 bg-red-600 text-white rounded-2xl shadow-lg transform rotate-3">
                  <p className="text-xs font-bold">Auto-Embedded Affiliate Link</p>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-600 text-sm font-bold mb-6">
                <MousePointer2 className="w-4 h-4" /> Exclusive Feature
              </div>
              <h2 className="text-4xl font-bold mb-6 leading-tight">The Silent Referral System</h2>
              <p className="text-zinc-600 text-lg mb-8 leading-relaxed">
                Every tool, blog post, and website your audience creates using Rizzos AI includes a subtle, high-converting "Powered by Rizzos AI" badge.
              </p>
              <ul className="space-y-4">
                {[
                  "Automatic ID Injection: Your affiliate ID is baked into every asset created.",
                  "Passive Growth: Earn from users who discover Rizzos through your content creators.",
                  "Non-Intrusive Design: Professional badges that enhance trust while driving clicks.",
                  "Viral Loop: One referral can lead to dozens more through their own generated sites."
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-red-600 shrink-0" />
                    <span className="text-zinc-700 font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Training & Universal Access Section */}
      <section className="py-24 px-6 border-t border-zinc-100 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Universal Training & Access</h2>
            <p className="text-zinc-500 text-lg max-w-2xl mx-auto">
              Our training videos and platform are optimized for every device—iPhone, Android, Pixel, and Desktop. Learn and earn from anywhere in the world.
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <VideoPlayer url="https://www.youtube.com/watch?v=ysz5S6PUM-U" />
            <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {['iPhone', 'Android', 'Pixel', 'Desktop'].map((device) => (
                <div key={device} className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100 font-bold text-zinc-500 text-sm">
                  {device} Compatible
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Software Download Section */}
      <section className="py-24 px-6 bg-zinc-900 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-red-600/10 blur-[120px] rounded-full" />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white text-sm font-bold mb-6">
                <Monitor className="w-4 h-4" /> Open Software
              </div>
              <h2 className="text-4xl md:text-5xl font-bold mb-8 leading-tight">
                The Rizzos <br />Tutorial Recording Studio
              </h2>
              <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
                Download **OBS Studio** (the world's most powerful open-source recording software) for free to start creating your marketing videos. Ready to turn those videos into a business? Upgrade to a Rizzos Pro subscription to unlock our Master AI Suite and high-speed hosting.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a 
                  href="https://obsproject.com/download" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-8 py-4 bg-white text-zinc-900 font-bold rounded-2xl hover:bg-zinc-100 transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" /> Download Free Recording Software
                </a>
                <Link to={pricingLink} className="px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all flex items-center justify-center gap-2">
                  Upgrade to Pro Subscription
                </Link>
              </div>
            </div>
            <div className="p-10 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-6">Why Upgrade?</h3>
              <ul className="space-y-4">
                {[
                  "Cloud-Sync: Manage your software from any device",
                  "AI Turbo: 10x faster content generation speeds",
                  "Automated Indexing: One-click Google submittal",
                  "Priority Support: Direct access to our tech team"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                    <span className="text-zinc-300 font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Training & Universal Access Section */}
      <section className="py-24 px-6 border-t border-zinc-100 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Universal Training & Access</h2>
            <p className="text-zinc-500 text-lg max-w-2xl mx-auto">
              Our training videos and platform are optimized for every device—iPhone, Android, Pixel, and Desktop. Learn and earn from anywhere in the world.
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <VideoPlayer url="https://www.youtube.com/watch?v=ysz5S6PUM-U" />
            <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {['iPhone', 'Android', 'Pixel', 'Desktop'].map((device) => (
                <div key={device} className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100 font-bold text-zinc-500 text-sm">
                  {device} Compatible
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Software Download Section */}
      <section className="py-24 px-6 bg-zinc-900 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-red-600/10 blur-[120px] rounded-full" />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white text-sm font-bold mb-6">
                <Monitor className="w-4 h-4" /> Open Software
              </div>
              <h2 className="text-4xl md:text-5xl font-bold mb-8 leading-tight">
                The Rizzos <br />Tutorial Recording Studio
              </h2>
              <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
                Download **OBS Studio** (the world's most powerful open-source recording software) for free to start creating your marketing videos. Ready to turn those videos into a business? Upgrade to a Rizzos Pro subscription to unlock our Master AI Suite and high-speed hosting.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a 
                  href="https://obsproject.com/download" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-8 py-4 bg-white text-zinc-900 font-bold rounded-2xl hover:bg-zinc-100 transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" /> Download Free Recording Software
                </a>
                <Link to={pricingLink} className="px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all flex items-center justify-center gap-2">
                  Upgrade to Pro Subscription
                </Link>
              </div>
            </div>
            <div className="p-10 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-6">Why Upgrade?</h3>
              <ul className="space-y-4">
                {[
                  "Cloud-Sync: Manage your software from any device",
                  "AI Turbo: 10x faster content generation speeds",
                  "Automated Indexing: One-click Google submittal",
                  "Priority Support: Direct access to our tech team"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-red-500 shrink-0" />
                    <span className="text-zinc-300 font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Payouts & Resources Section */}
      <section className="py-24 px-6 bg-zinc-50 border-y border-zinc-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {/* Payouts */}
            <div className="p-10 rounded-[40px] bg-white border border-zinc-100 shadow-sm">
              <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-8 text-emerald-600">
                <Calendar className="w-7 h-7" />
              </div>
              <h3 className="text-3xl font-bold mb-6">Reliable Payouts</h3>
              <div className="space-y-6">
                <div className="flex items-center justify-between py-4 border-b border-zinc-50">
                  <span className="text-zinc-500 font-medium">Schedule</span>
                  <span className="font-bold">Monthly (Net-30)</span>
                </div>
                <div className="flex items-center justify-between py-4 border-b border-zinc-50">
                  <span className="text-zinc-500 font-medium">Minimum Payout</span>
                  <span className="font-bold">$50.00</span>
                </div>
                <div className="flex items-center justify-between py-4 border-b border-zinc-50">
                  <span className="text-zinc-500 font-medium">Methods</span>
                  <span className="font-bold text-orange-500">Bitcoin (Direct-to-Wallet)</span>
                </div>
              </div>
              <p className="mt-8 text-zinc-500 text-sm italic">
                * Bitcoin payouts are delivered instantly to your wallet. No middleman, no restrictions, total freedom.
              </p>
            </div>

            {/* Resources */}
            <div className="p-10 rounded-[40px] bg-zinc-900 text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Target className="w-32 h-32" />
              </div>
              <div className="w-14 h-14 bg-red-600 rounded-2xl flex items-center justify-center mb-8 text-white">
                <Zap className="w-7 h-7" />
              </div>
              <h3 className="text-3xl font-bold mb-6">Marketing Resources</h3>
              <p className="text-zinc-400 mb-8 leading-relaxed">
                We provide everything you need to succeed. Access your partner portal for high-converting assets:
              </p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: ImageIcon, label: "Banners & Ads" },
                  { icon: FileText, label: "Email Swipes" },
                  { icon: Video, label: "Video Assets" },
                  { icon: Target, label: "Landing Pages" }
                ].map((item, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
                    <item.icon className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-bold">{item.label}</span>
                  </div>
                ))}
              </div>
              <Link to="/auth" className="mt-10 w-full py-4 bg-white text-zinc-900 font-bold rounded-2xl hover:bg-zinc-100 transition-all flex items-center justify-center gap-2">
                Access Portal <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Benefits & Transparency */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 text-blue-600">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Guaranteed Start</h3>
              <p className="text-zinc-600 leading-relaxed mb-4">
                Struggling to find your first lead? Our automated rotator system is designed to help new partners get their first 2 referrals directly from our platform traffic. 
              </p>
              <p className="text-zinc-600 leading-relaxed font-bold">
                Bonus: You don't get charged for the system helping you get your first referrer.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-zinc-900/10 rounded-2xl flex items-center justify-center mb-6 text-zinc-900">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Transparent Fees</h3>
              <p className="text-zinc-600 leading-relaxed">
                To maintain our world-class AI infrastructure and provide high-speed hosting, we require a small, one-time admin fee for program participation. No hidden costs or surprises.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 text-emerald-600">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Free Google Traffic</h3>
              <p className="text-zinc-600 leading-relaxed">
                Learn how to index your sites on Google for free. Note: This is not "magic software"—SEO takes time and effort. You set it up once, and we show you how to build lasting authority.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Key Benefits & Transparency */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 text-blue-600">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Guaranteed Start</h3>
              <p className="text-zinc-600 leading-relaxed mb-4">
                Struggling to find your first lead? Our automated rotator system is designed to help new partners get their first 2 referrals directly from our platform traffic. 
              </p>
              <p className="text-zinc-600 leading-relaxed font-bold">
                Bonus: You don't get charged for the system helping you get your first referrer.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-zinc-900/10 rounded-2xl flex items-center justify-center mb-6 text-zinc-900">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Transparent Fees</h3>
              <p className="text-zinc-600 leading-relaxed">
                To maintain our world-class AI infrastructure and provide high-speed hosting, we require a small, one-time admin fee for program participation. No hidden costs or surprises.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 text-emerald-600">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Free Google Traffic</h3>
              <p className="text-zinc-600 leading-relaxed">
                Learn how to index your sites on Google for free. Note: This is not "magic software"—SEO takes time and effort. You set it up once, and we show you how to build lasting authority.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Value Section */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight mb-4">A Product That Sells Itself</h2>
            <p className="text-zinc-500 text-lg">Our crypto affiliate program offers the fastest hosting and the best AI tools, making it the best and fairest affiliate program on the internet today. You're offering:</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Blazing-Fast Hosting</h3>
              <p className="text-zinc-600 leading-relaxed">Enterprise-grade NVMe servers that give websites a real performance and SEO advantage.</p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Powerful AI Tools</h3>
              <p className="text-zinc-600 leading-relaxed">An integrated content studio that helps users create blogs, ads, and even entire websites in minutes.</p>
            </div>
            <div className="p-8 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all group shadow-sm">
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-4">Simplicity and Automation</h3>
              <p className="text-zinc-600 leading-relaxed">A platform that handles the technical headaches, so your audience can focus on growing their business.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Steps Section */}
      <section className="py-24 px-6 bg-zinc-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight mb-4">Your Path to Earning is Simple</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white mx-auto mb-8">1</div>
              <h3 className="text-xl font-bold mb-4">Sign Up for Free</h3>
              <p className="text-zinc-400">Create your free affiliate account in seconds. No purchase or credit card required.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-red-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white mx-auto mb-8">2</div>
              <h3 className="text-xl font-bold mb-4">Share Your Unique Link</h3>
              <p className="text-zinc-400">Grab your personal affiliate link from your dashboard and share it with your audience.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-red-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white mx-auto mb-8">3</div>
              <h3 className="text-xl font-bold mb-4">Earn Recurring Revenue</h3>
              <p className="text-zinc-400">Earn up to 80% commission every month for every customer who signs up for a plan through your link.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto bg-gradient-to-br from-red-600 to-blue-600 rounded-[40px] p-12 md:p-20 text-center relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 left-0 w-full h-full bg-white/10 blur-[100px] rounded-full" />
          <div className="relative z-10">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-8">Ready to Start Earning?</h2>
            <p className="text-white/80 text-xl mb-12 max-w-2xl mx-auto">
              Join one of the most generous affiliate programs in the industry. It's free, simple, and rewarding.
            </p>
            <Link to="/auth" className="inline-flex items-center gap-2 px-10 py-5 bg-white text-zinc-900 font-bold rounded-2xl hover:bg-zinc-100 transition-all shadow-lg">
              Become an Affiliate Today <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Disclaimer Section */}
      <section className="py-12 px-6 border-t border-zinc-100 bg-zinc-50/50">
        <div className="max-w-7xl mx-auto text-center text-zinc-400 text-xs md:text-sm leading-relaxed">
          <p className="mb-4">
            <span className="font-bold text-zinc-500 uppercase tracking-wider">Affiliate Earnings Disclaimer:</span> Affiliate commissions are not guaranteed and depend entirely on your individual marketing efforts, audience engagement, and conversion rates. Rizzosai provides the infrastructure and tools; your results will vary.
          </p>
          <p>
            Rizzosai is a professional SaaS (Software as a Service) platform. We strictly prohibit spam, deceptive marketing, or any practices that violate our Terms of Service. All affiliate activities must comply with local laws and regulations.
          </p>
          <p className="mt-4 font-medium text-zinc-500">
            * The "first 2 referrals" assistance is provided through our internal traffic rotator and is subject to current platform demand. SEO and Google indexing results are not instantaneous and require adherence to our provided training guides.
          </p>
          <div className="mt-8 pt-8 border-t border-zinc-200">
            <h4 className="text-zinc-500 font-bold mb-4 uppercase tracking-widest">Recommended Traffic Sources (Bitcoin Community):</h4>
            <div className="flex flex-wrap justify-center gap-4 text-zinc-400 font-medium italic underline underline-offset-4">
              <a href="https://bitcointalk.org" target="_blank" rel="noopener noreferrer">Bitcointalk Forum</a>
              <a href="https://forum.bitcoin.com" target="_blank" rel="noopener noreferrer">Bitcoin.com Forum</a>
              <a href="https://www.reddit.com/r/Bitcoin" target="_blank" rel="noopener noreferrer">r/Bitcoin Ads</a>
              <a href="https://cryptopanic.com" target="_blank" rel="noopener noreferrer">CryptoPanic</a>
            </div>
          </div>
        </div>
          <p className="mt-4 font-medium text-zinc-500">
            * The "first 2 referrals" assistance is provided through our internal traffic rotator and is subject to current platform demand. SEO and Google indexing results are not instantaneous and require adherence to our provided training guides.
          </p>
          <div className="mt-8 pt-8 border-t border-zinc-200">
            <h4 className="text-zinc-500 font-bold mb-4 uppercase tracking-widest">Recommended Traffic Sources (Bitcoin Community):</h4>
            <div className="flex flex-wrap justify-center gap-4 text-zinc-400 font-medium italic underline underline-offset-4">
              <a href="https://bitcointalk.org" target="_blank" rel="noopener noreferrer">Bitcointalk Forum</a>
              <a href="https://forum.bitcoin.com" target="_blank" rel="noopener noreferrer">Bitcoin.com Forum</a>
              <a href="https://www.reddit.com/r/Bitcoin" target="_blank" rel="noopener noreferrer">r/Bitcoin Ads</a>
              <a href="https://cryptopanic.com" target="_blank" rel="noopener noreferrer">CryptoPanic</a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
