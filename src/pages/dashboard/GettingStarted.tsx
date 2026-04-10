import { Rocket, Sparkles, Globe, Settings, ArrowRight, DollarSign, BookOpen, ShieldCheck, ArrowLeft, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function GettingStarted() {
  const navigate = useNavigate();
  const [bitcoinAffiliateLink, setBitcoinAffiliateLink] = useState('https://www.binance.com/register?ref=HC57EWWV');

  useEffect(() => {
    fetch('/api/public/settings')
      .then(res => res.json())
      .then(data => {
        if (data.bitcoin_affiliate_link) {
          setBitcoinAffiliateLink(data.bitcoin_affiliate_link);
        }
      })
      .catch(err => console.error('Error fetching public settings:', err));
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-10 p-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <section className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-zinc-900">Welcome to Rizzosai!</h1>
        <p className="text-xl text-zinc-500">
          We are so excited to have you here. This guide will help you get started, even if you've never used the internet before!
        </p>
      </section>

      <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6">
        <h2 className="text-2xl font-bold text-zinc-900">What is this dashboard?</h2>
        <p className="text-zinc-600">
          Think of this dashboard as your "command center." From here, you can build websites, manage your domain names, and even earn extra money.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link to="/dashboard/my-websites" className="p-4 bg-zinc-50 rounded-xl hover:bg-zinc-100 transition-colors">
            <h3 className="font-bold">My Websites</h3>
            <p className="text-sm text-zinc-500">Build and manage your sites.</p>
          </Link>
          <Link to="/dashboard/registrar" className="p-4 bg-zinc-50 rounded-xl hover:bg-zinc-100 transition-colors">
            <h3 className="font-bold">Domain Registrar Settings</h3>
            <p className="text-sm text-zinc-500">Connect your own domain name.</p>
          </Link>
          <Link to="/dashboard/referrals" className="p-4 bg-zinc-50 rounded-xl hover:bg-zinc-100 transition-colors">
            <h3 className="font-bold">Affiliate Program</h3>
            <p className="text-sm text-zinc-500">Earn extra cash by sharing your link.</p>
          </Link>
          <Link to="/dashboard/settings" className="p-4 bg-zinc-50 rounded-xl hover:bg-zinc-100 transition-colors">
            <h3 className="font-bold">Settings</h3>
            <p className="text-sm text-zinc-500">Manage your account.</p>
          </Link>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600 font-bold text-xl flex-shrink-0"><Globe /></div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Why a Domain Name Matters</h2>
            <p className="text-zinc-600 mt-1">
              A domain name (like `yourname.com`) is your permanent address on the internet. It's how people find you. It makes you look professional and trustworthy.
            </p>
            <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-3">
              <Zap className="w-5 h-5 text-blue-600" />
              <p className="text-xs text-blue-800 leading-relaxed">
                <strong>Beginner Tip:</strong> If you don't want to buy a domain yet, you can use a <strong>Free Subdomain</strong> (like `yourname.rizzosai.com`) for any website you build. It's instant and requires zero setup!
              </p>
            </div>
            <p className="text-zinc-800 font-medium mt-2">
              Ready for your own brand? We recommend <a href="https://www.namesilo.com/?rid=ec52968bv" target="_blank" rel="noopener noreferrer" className="text-red-600 font-bold hover:underline">NameSilo</a> as the cheapest and most reliable option.
            </p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xl flex-shrink-0"><Settings /></div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Connecting Your Domain</h2>
            <p className="text-zinc-600 mt-1">
              To use your own domain, you'll need to enter your API keys from your domain registrar (like NameSilo, Namecheap, or OpenSRS) in the <Link to="/dashboard/registrar" className="text-blue-600 font-bold">Registrar Settings</Link>. This tells our system how to automatically upload your website to your domain.
            </p>
            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <p className="text-xs text-emerald-800 leading-relaxed">
                <strong>100% Private & Secure:</strong> Your API keys are masked and encrypted. Even the platform administrator cannot see them. Your account privacy is our top priority.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold text-xl flex-shrink-0"><DollarSign /></div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Earn Extra Cash</h2>
            <p className="text-zinc-600 mt-1">
              Want to make some extra money? You can share your personal <Link to="/dashboard/referrals" className="text-green-600 font-bold">Affiliate Link</Link> with friends and family. If they sign up using your link, you earn a commission!
            </p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold text-xl flex-shrink-0">₿</div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Get Bitcoin (No Fees)</h2>
            <p className="text-zinc-600 mt-1">
              To activate your account and receive commissions, you'll need Bitcoin. We recommend using <a href={bitcoinAffiliateLink} target="_blank" rel="noopener noreferrer" className="text-orange-600 font-bold hover:underline">Binance</a>. It's the simplest way to buy Bitcoin with zero fees for international users.
            </p>
            <p className="text-zinc-800 font-medium mt-2 flex gap-4">
              <Link to="/crypto-guide" className="text-orange-600 font-bold hover:underline">Crypto Guide</Link>
              <span className="text-zinc-300">|</span>
              <Link to="/onboarding" className="text-red-600 font-bold hover:underline flex items-center gap-1">
                <Rocket className="w-4 h-4" />
                New User Success Guide
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link 
          to="/dashboard"
          className="inline-flex items-center gap-2 px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
        >
          Go to Dashboard <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    </div>
  );
}
