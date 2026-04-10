import { motion } from 'framer-motion';
import { ShieldAlert, Key, Smartphone, Facebook, ArrowRight, ArrowLeft, ExternalLink, Bitcoin, Wallet, CheckCircle2, Info, MousePointer2, Copy, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function OnboardingGuide() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [bitcoinAffiliateLink, setBitcoinAffiliateLink] = useState('https://www.binance.com/register?ref=HC57EWWV');
  const [coinjarAffiliateLink, setCoinjarAffiliateLink] = useState('https://invite.coinjar.com/EIvL/join?af_referral_uid=user_19683343');
  const [swyftxAffiliateLink, setSwyftxAffiliateLink] = useState('https://trade.swyftx.com/register/?ref=grantrizzoli2');

  const finalRedirect = searchParams.get('redirect') || '/dashboard';

  useEffect(() => {
    fetch('/api/public/settings')
      .then(res => res.json())
      .then(data => {
        if (data.bitcoin_affiliate_link) {
          setBitcoinAffiliateLink(data.bitcoin_affiliate_link);
        }
        if (data.coinjar_affiliate_link) {
          setCoinjarAffiliateLink(data.coinjar_affiliate_link);
        }
        if (data.swyftx_affiliate_link) {
          setSwyftxAffiliateLink(data.swyftx_affiliate_link);
        }
      })
      .catch(err => console.error('Failed to fetch settings:', err));
  }, []);

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Hero Section */}
      <section className="relative py-16 overflow-hidden border-b border-zinc-100 bg-zinc-50">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.05)_0%,transparent_70%)]" />
        </div>
        
        <div className="max-w-4xl mx-auto px-6 relative z-10 text-center">
          <button 
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </button>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-full text-sm font-bold mb-6"
          >
            <Bitcoin className="w-4 h-4" />
            Step-by-Step Beginner Guide
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-bold tracking-tight text-zinc-900 mb-6"
          >
            How to Buy <span className="text-orange-600">Bitcoin</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-zinc-600 max-w-2xl mx-auto leading-relaxed"
          >
            Welcome to Rizzos AI! If you're new to the internet or Bitcoin, don't worry. 
            I've been exactly where you are, and I'm going to show you exactly how to get started.
          </motion.p>
        </div>
      </section>

      {/* Personal Note */}
      <div className="max-w-3xl mx-auto px-6 mt-12">
        <div className="bg-blue-50 border border-blue-100 rounded-3xl p-8 flex gap-6 items-start">
          <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/20">
            <Info className="w-6 h-6" />
          </div>
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-blue-900">A Personal Note from Me</h3>
            <p className="text-blue-800 leading-relaxed italic">
              "When I first got my computer, I didn't even know what a 'mouse' was. I remember looking at it and wondering how it worked! I didn't know what Google was, and I certainly didn't know how to click on things. It took me a long time to learn, so if you feel a bit confused, just know that I've been exactly where you are."
            </p>
          </div>
        </div>
      </div>

      {/* Main Guide Content */}
      <div className="max-w-3xl mx-auto px-6 mt-16 space-y-20">
        
        {/* Section 1: Trusted Exchanges */}
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-zinc-900 text-white rounded-xl flex items-center justify-center font-bold">1</div>
            <h2 className="text-2xl font-bold text-zinc-900">Pick a Trusted Exchange</h2>
          </div>
          <p className="text-zinc-600 leading-relaxed">
            We only recommend the best and most trusted Bitcoin exchanges. These are like online banks for your Bitcoin. They are secure and used by millions of people.
          </p>
          
          <div className="grid sm:grid-cols-2 gap-4">
            <a 
              href={bitcoinAffiliateLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-6 bg-white border border-zinc-100 rounded-2xl hover:border-orange-500 hover:shadow-md transition-all group"
            >
              <h4 className="font-bold text-zinc-900 mb-1 group-hover:text-orange-600 transition-colors">Binance</h4>
              <p className="text-sm text-zinc-500">Great for everyone worldwide. Simple and fast.</p>
            </a>
            <a 
              href={coinjarAffiliateLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-6 bg-white border border-zinc-100 rounded-2xl hover:border-orange-500 hover:shadow-md transition-all group"
            >
              <h4 className="font-bold text-zinc-900 mb-1 group-hover:text-orange-600 transition-colors">CoinJar</h4>
              <p className="text-sm text-zinc-500">Excellent for Australia. Supports PayID.</p>
            </a>
            <a 
              href={swyftxAffiliateLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-6 bg-white border border-zinc-100 rounded-2xl hover:border-orange-500 hover:shadow-md transition-all group"
            >
              <h4 className="font-bold text-zinc-900 mb-1 group-hover:text-orange-600 transition-colors">Swyftx</h4>
              <p className="text-sm text-zinc-500">Great mobile app for Australian users.</p>
            </a>
            <a 
              href="https://strike.me/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-6 bg-white border border-zinc-100 rounded-2xl hover:border-orange-500 hover:shadow-md transition-all group"
            >
              <h4 className="font-bold text-zinc-900 mb-1 group-hover:text-orange-600 transition-colors">Strike</h4>
              <p className="text-sm text-zinc-500">The easiest app for people in the US.</p>
            </a>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-zinc-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-orange-500" />
              Secure Hardware Wallets (Highly Recommended)
            </h4>
            <p className="text-sm text-zinc-600 leading-relaxed">
              For maximum security, we recommend moving your Bitcoin to a hardware wallet. These are physical devices that keep your Bitcoin offline.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <a 
                href="https://shop.ledger.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-4 bg-zinc-50 border border-zinc-100 rounded-xl hover:border-zinc-300 transition-all flex items-center justify-between group"
              >
                <span className="font-bold text-zinc-900">Ledger Wallet</span>
                <ExternalLink className="w-4 h-4 text-zinc-300 group-hover:text-zinc-900" />
              </a>
              <a 
                href="https://trezor.io/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-4 bg-zinc-50 border border-zinc-100 rounded-xl hover:border-zinc-300 transition-all flex items-center justify-between group"
              >
                <span className="font-bold text-zinc-900">Trezor Wallet</span>
                <ExternalLink className="w-4 h-4 text-zinc-300 group-hover:text-zinc-900" />
              </a>
            </div>
          </div>

          <div className="bg-zinc-50 rounded-2xl p-6 space-y-4">
            <h4 className="font-bold text-zinc-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Confirming Your Identity (KYC)
            </h4>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Before you can buy Bitcoin, these companies need to know who you are. This is a standard security step called "KYC" (Know Your Customer). It keeps the system safe. 
              <strong> You will usually need a photo of your Driver's License or Passport.</strong> Just follow the instructions in the app—it's as secure as a big bank.
            </p>
          </div>
        </section>

        {/* Section 2: Copy & Paste */}
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-zinc-900 text-white rounded-xl flex items-center justify-center font-bold">2</div>
            <h2 className="text-2xl font-bold text-zinc-900">How to Copy and Paste</h2>
          </div>
          <p className="text-zinc-600 leading-relaxed">
            This is the most important skill! To send Bitcoin, you use a "Bitcoin Address" (a long string of random letters). 
            <strong> NEVER try to type this by hand.</strong> You must always Copy and Paste it.
          </p>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h4 className="font-bold text-zinc-900 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-blue-600" />
                On Your Phone
              </h4>
              <ol className="space-y-3 text-sm text-zinc-600">
                <li className="flex gap-3">
                  <span className="font-bold text-zinc-900">1.</span>
                  <span><strong>Press and hold your finger down</strong> on the Bitcoin address until a menu appears.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold text-zinc-900">2.</span>
                  <span>Tap the word <strong>"Copy"</strong>.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold text-zinc-900">3.</span>
                  <span>Go to your exchange app, <strong>press and hold</strong> in the empty box, and tap <strong>"Paste"</strong>.</span>
                </li>
              </ol>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-zinc-900 flex items-center gap-2">
                <MousePointer2 className="w-5 h-5 text-purple-600" />
                On Your Computer
              </h4>
              <ol className="space-y-3 text-sm text-zinc-600">
                <li className="flex gap-3">
                  <span className="font-bold text-zinc-900">1.</span>
                  <span>Click and drag your mouse across the address to highlight it.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold text-zinc-900">2.</span>
                  <span><strong>Right-click</strong> on the highlighted text and click <strong>"Copy"</strong>.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-bold text-zinc-900">3.</span>
                  <span><strong>Right-click</strong> in the box where you want to put it and click <strong>"Paste"</strong>.</span>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* Section 3: The Golden Rule */}
        <section className="bg-red-600 text-white p-10 rounded-[40px] text-center space-y-6 shadow-2xl shadow-red-600/20">
          <ShieldAlert className="w-16 h-16 mx-auto" />
          <h2 className="text-3xl font-black uppercase tracking-tight">The Golden Rule</h2>
          <p className="text-xl font-bold leading-relaxed">
            DOUBLE CHECK EVERY SINGLE LETTER AND NUMBER OF THE BITCOIN ADDRESS BEFORE YOU SUBMIT ANY WITHDRAWALS.
          </p>
          <p className="text-red-100 text-sm">
            If you send Bitcoin to the wrong address, it is gone forever. There is no "undo" button. 
            Take your time. Match the first 5 and last 5 letters exactly.
          </p>
        </section>

        {/* Section 4: Self-Custody & Security */}
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-zinc-900 text-white rounded-xl flex items-center justify-center font-bold">3</div>
            <h2 className="text-2xl font-bold text-zinc-900">How to Never Lose Your Bitcoin</h2>
          </div>
          <p className="text-zinc-600 leading-relaxed">
            Owning Bitcoin is like being your own bank. It gives you incredible freedom, but you must be responsible. 
            <strong> Not your keys, not your coins.</strong>
          </p>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-8 space-y-4">
              <h3 className="text-lg font-bold text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                The Exchange Rule
              </h3>
              <p className="text-sm text-emerald-800 leading-relaxed">
                Exchanges like Binance are great for buying, but you should <strong>never keep large amounts of Bitcoin there.</strong> 
                If the exchange gets hacked or closes, your money is gone. Only keep a small amount on exchanges.
              </p>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-3xl p-8 space-y-4">
              <h3 className="text-lg font-bold text-blue-900 flex items-center gap-2">
                <Key className="w-5 h-5" />
                Your Private Keys
              </h3>
              <p className="text-sm text-blue-800 leading-relaxed">
                When you make your own wallet, you'll get a "Seed Phrase" (12-24 words). 
                <strong> Write these words down on paper and hide them.</strong> Never take a photo of them or put them on a computer. These words are the only way to get your money back if you lose your phone.
              </p>
            </div>
          </div>

          <div className="text-center">
            <Link 
              to="/dashboard/guides?id=bitcoin-security-self-custody"
              className="inline-flex items-center gap-2 text-red-600 font-bold hover:underline"
            >
              Read the Full Security Guide <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Section 5: Payout Address - THE MOST IMPORTANT PART */}
        <section className="space-y-8 p-8 bg-orange-50 border-2 border-orange-200 rounded-[40px]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-600 text-white rounded-2xl flex items-center justify-center font-bold text-xl shadow-lg shadow-orange-600/20">4</div>
            <h2 className="text-3xl font-bold text-zinc-900">How You Get Paid</h2>
          </div>
          
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-orange-100 shadow-sm">
              <p className="text-zinc-700 leading-relaxed text-lg">
                This is the <strong>most important step</strong> for your business. To receive your commissions, you must tell our system where to send your Bitcoin.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                <MousePointer2 className="w-5 h-5 text-orange-600" />
                Follow these steps exactly:
              </h3>
              <ol className="space-y-4">
                <li className="flex gap-4 p-4 bg-white rounded-2xl border border-zinc-100 shadow-sm">
                  <span className="w-8 h-8 bg-zinc-900 text-white rounded-lg flex items-center justify-center font-bold shrink-0">1</span>
                  <span className="text-zinc-700">Go to your <strong>Dashboard</strong> and click <strong>Settings</strong> (the gear icon ⚙️).</span>
                </li>
                <li className="flex gap-4 p-4 bg-white rounded-2xl border border-zinc-100 shadow-sm">
                  <span className="w-8 h-8 bg-zinc-900 text-white rounded-lg flex items-center justify-center font-bold shrink-0">2</span>
                  <span className="text-zinc-700">Find the box that says <strong>"Bitcoin Payout Address"</strong>.</span>
                </li>
                <li className="flex gap-4 p-4 bg-white rounded-2xl border border-zinc-100 shadow-sm">
                  <span className="w-8 h-8 bg-zinc-900 text-white rounded-lg flex items-center justify-center font-bold shrink-0">3</span>
                  <span className="text-zinc-700"><strong>Paste</strong> your address there (Right-click and Paste).</span>
                </li>
                <li className="flex gap-4 p-4 bg-orange-600 text-white rounded-2xl shadow-lg shadow-orange-600/20">
                  <span className="w-8 h-8 bg-white text-orange-600 rounded-lg flex items-center justify-center font-bold shrink-0">4</span>
                  <span className="font-bold">Click "Save Settings" at the bottom.</span>
                </li>
              </ol>
            </div>

            <div className="p-4 bg-orange-100 rounded-2xl flex items-start gap-3">
              <Info className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
              <p className="text-sm text-orange-800 font-medium">
                If this box is empty, we won't know where to send your money! Make sure you do this as soon as you get your wallet set up.
              </p>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="text-center pt-10">
          <h2 className="text-3xl font-bold text-zinc-900 mb-8">Ready to Activate Your Account?</h2>
          <div className="flex flex-col items-center gap-4">
            <Link 
              to={finalRedirect}
              className="inline-flex items-center gap-3 px-12 py-5 bg-red-600 text-white font-black text-lg rounded-2xl hover:bg-red-700 transition-all shadow-xl shadow-red-600/20 group"
            >
              {finalRedirect.includes('payment') ? 'Continue to Payment' : 'Go to My Dashboard'}
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </Link>
            <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest">
              Instant Activation via Bitcoin
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
