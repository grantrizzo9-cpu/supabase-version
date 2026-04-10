import { motion } from 'framer-motion';
import { ShieldAlert, Key, Smartphone, Facebook, ArrowRight, ExternalLink, Bitcoin, Wallet } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function OnboardingGuide() {
  const [searchParams] = useSearchParams();
  const [bitcoinAffiliateLink, setBitcoinAffiliateLink] = useState('https://www.binance.com/register?ref=HC57EWWV');

  const finalRedirect = searchParams.get('redirect') || '/dashboard';

  useEffect(() => {
    fetch('/api/public/settings')
      .then(res => res.json())
      .then(data => {
        if (data.bitcoin_affiliate_link) {
          setBitcoinAffiliateLink(data.bitcoin_affiliate_link);
        }
      })
      .catch(err => console.error('Failed to fetch settings:', err));
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden border-b border-zinc-100">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.03)_0%,transparent_70%)]" />
        </div>
        
        <div className="max-w-4xl mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-full text-sm font-bold mb-8"
          >
            <Bitcoin className="w-4 h-4" />
            Welcome to the Future of Finance
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight text-zinc-900 mb-6"
          >
            Your Path to <span className="text-red-600">Bitcoin</span> Success
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-zinc-500 max-w-2xl mx-auto leading-relaxed"
          >
            Congratulations on joining Rizzos AI. This guide will show you exactly how to secure your wealth and start earning today.
          </motion.p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-20 space-y-32">
        
        {/* Step 1: Getting Bitcoin */}
        <section className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="w-12 h-12 bg-zinc-900 text-white rounded-2xl flex items-center justify-center font-bold text-xl mb-6">01</div>
            <h2 className="text-3xl font-bold text-zinc-900 mb-4">Get Your First Bitcoin</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed">
              The easiest way to get started is by using a trusted platform like Swan Bitcoin or Strike. These platforms make it simple to buy Bitcoin and set up automatic savings.
            </p>
            <a 
              href={bitcoinAffiliateLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all group"
            >
              Get Bitcoin Easy
              <ExternalLink className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
          <div className="bg-zinc-50 p-8 rounded-3xl border border-zinc-100">
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm">
                <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm">Download App</div>
                  <div className="text-xs text-zinc-400">Swan or Strike</div>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm">Link Bank</div>
                  <div className="text-xs text-zinc-400">Secure connection</div>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                  <Bitcoin className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm">Buy Bitcoin</div>
                  <div className="text-xs text-zinc-400">Start with any amount</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Step 2: Security */}
        <section className="bg-zinc-900 text-white p-12 rounded-[40px] relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 opacity-10">
            <ShieldAlert className="w-64 h-64" />
          </div>
          
          <div className="relative z-10 max-w-2xl">
            <div className="w-12 h-12 bg-white text-zinc-900 rounded-2xl flex items-center justify-center font-bold text-xl mb-6">02</div>
            <h2 className="text-4xl font-bold mb-6">Protect Your Secret Keys</h2>
            <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
              When you set up a Bitcoin wallet, you will be given a "Seed Phrase" or "Secret Key" (usually 12 or 24 words). This is the <span className="text-white font-bold underline">only way</span> to access your money.
            </p>
            
            <div className="grid sm:grid-cols-2 gap-6 mb-8">
              <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
                <div className="flex items-center gap-3 mb-3 text-red-400">
                  <ShieldAlert className="w-5 h-5" />
                  <span className="font-bold text-sm uppercase tracking-wider">The Danger</span>
                </div>
                <p className="text-sm text-zinc-400">
                  If you lose your keys, your money is gone <span className="text-white font-bold">forever</span>. If you keep them on your computer, hackers can steal them.
                </p>
              </div>
              <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
                <div className="flex items-center gap-3 mb-3 text-emerald-400">
                  <Key className="w-5 h-5" />
                  <span className="font-bold text-sm uppercase tracking-wider">The Solution</span>
                </div>
                <p className="text-sm text-zinc-400">
                  Write them down on paper. Store it in a safe. <span className="text-white font-bold">Never</span> take a photo of it or save it online.
                </p>
              </div>
            </div>
            
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-sm text-red-400 font-medium">
                <strong>NEVER SHARE YOUR KEYS:</strong> Only use them when you are logging into your own trusted wallet. No support agent will ever ask for them.
              </p>
            </div>
          </div>
        </section>

        {/* Step 3: Marketing */}
        <section className="grid md:grid-cols-2 gap-12 items-center">
          <div className="order-2 md:order-1 bg-zinc-50 p-8 rounded-3xl border border-zinc-100">
            <div className="space-y-4">
              <div className="p-4 bg-white rounded-2xl shadow-sm border border-zinc-100">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                  <span className="text-xs font-bold text-zinc-400 uppercase">Live Strategy</span>
                </div>
                <p className="text-sm text-zinc-600">
                  "Just joined Rizzos AI and finally understand Bitcoin. Check it out if you want to secure your future!"
                </p>
              </div>
              <div className="p-4 bg-white rounded-2xl shadow-sm border border-zinc-100">
                <div className="flex items-center gap-3 mb-2">
                  <Facebook className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-zinc-400 uppercase">Target Groups</span>
                </div>
                <ul className="text-xs text-zinc-500 space-y-1">
                  <li>• Bitcoin for Beginners</li>
                  <li>• Passive Income Strategies</li>
                  <li>• Financial Freedom 2026</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="order-1 md:order-2">
            <div className="w-12 h-12 bg-zinc-900 text-white rounded-2xl flex items-center justify-center font-bold text-xl mb-6">03</div>
            <h2 className="text-3xl font-bold text-zinc-900 mb-4">Get Your Link in Front of Thousands</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed">
              To start earning, you need to share your affiliate link. The best way is to join Facebook groups related to Bitcoin, Passive Income, and Finance.
            </p>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-6 h-6 bg-zinc-100 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-1">1</div>
                <p className="text-sm text-zinc-600">Search for "Bitcoin Beginners" or "Financial Freedom" on Facebook.</p>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-6 h-6 bg-zinc-100 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-1">2</div>
                <p className="text-sm text-zinc-600">Provide value first—answer questions and be helpful.</p>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-6 h-6 bg-zinc-100 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-1">3</div>
                <p className="text-sm text-zinc-600">Share your link when people ask for recommendations.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="text-center py-20 border-t border-zinc-100">
          <h2 className="text-3xl font-bold text-zinc-900 mb-8">Ready to Start Your Journey?</h2>
          <Link 
            to={finalRedirect}
            className="inline-flex items-center gap-2 px-10 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 group"
          >
            {finalRedirect.includes('payment') ? 'Continue to Payment' : 'Go to My Dashboard'}
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </section>
      </div>
    </div>
  );
}
