import { ArrowLeft, CreditCard, Smartphone, ShieldCheck, ExternalLink, Zap, Bitcoin, Shield } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function CryptoGuide() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');
  const [bitcoinAffiliateLink, setBitcoinAffiliateLink] = useState('https://www.binance.com/register?ref=HC57EWWV');
  const [coinjarAffiliateLink, setCoinjarAffiliateLink] = useState('https://invite.coinjar.com/EIvL/join?af_referral_uid=user_19683343');
  const [swyftxAffiliateLink, setSwyftxAffiliateLink] = useState('https://trade.swyftx.com/register/?ref=grantrizzoli2');
  const [ledgerAffiliateLink, setLedgerAffiliateLink] = useState('https://shop.ledger.com/?referral_id=TODO');
  const [trezorAffiliateLink, setTrezorAffiliateLink] = useState('https://trezor.io/?offer_id=TODO');

  useEffect(() => {
    fetch('/api/public/settings')
      .then(res => res.json())
      .then(data => {
        if (data.bitcoin_affiliate_link) setBitcoinAffiliateLink(data.bitcoin_affiliate_link);
        if (data.coinjar_affiliate_link) setCoinjarAffiliateLink(data.coinjar_affiliate_link);
        if (data.swyftx_affiliate_link) setSwyftxAffiliateLink(data.swyftx_affiliate_link);
        if (data.ledger_affiliate_link) setLedgerAffiliateLink(data.ledger_affiliate_link);
        if (data.trezor_affiliate_link) setTrezorAffiliateLink(data.trezor_affiliate_link);
      })
      .catch(err => console.error('Error fetching public settings:', err));
  }, []);

  const steps = [
    {
      title: "Choose a Reliable Exchange",
      desc: "Don't worry, these are trusted platforms used by millions. Buying Bitcoin is as simple as using any other app.",
      icon: <ShieldCheck className="w-6 h-6 text-emerald-500" />,
      options: [
        { name: "Binance", url: bitcoinAffiliateLink, benefit: "Best for international users & recurring buys" },
        { name: "Strike", url: "https://strike.me/", benefit: "Zero fees, instant buys (US & Global)" },
        { name: "River Financial", url: "https://river.com/", benefit: "High security, zero fee DCA" },
        { name: "CoinJar", url: coinjarAffiliateLink, benefit: "Best for Australia (PayID)" },
        { name: "Swyftx", url: swyftxAffiliateLink, benefit: "Great mobile app (Australia)" }
      ]
    },
    {
      title: "Verify Your Identity",
      desc: "Just like opening a bank account, you'll need a Driver's License or Passport. It's standard and very secure.",
      icon: <Smartphone className="w-6 h-6 text-blue-500" />
    },
    {
      title: "Deposit Funds",
      desc: "Use your bank's app to send money to the exchange. It's usually instant and works just like a regular transfer.",
      icon: <CreditCard className="w-6 h-6 text-red-500" />
    },
    {
      title: "Buy Bitcoin (BTC)",
      desc: "Once your funds arrive, search for BTC and click 'Buy'. You don't have to buy a whole Bitcoin—you can start with just $10!",
      icon: <div className="w-6 h-6 flex items-center justify-center font-bold text-orange-500">₿</div>
    }
  ];

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>

        <h1 className="text-4xl md:text-6xl font-bold mb-6">Bitcoin is Simple. <span className="text-orange-500">Don't Let It Scare You.</span></h1>
        <p className="text-xl text-zinc-600 mb-12">We use Bitcoin because it gives you total financial freedom—no banks, no delays, and instant global payouts. Follow this simple guide to get started in under 10 minutes.</p>

        <div className="grid gap-8 mb-16">
          <div className="p-8 bg-orange-50 rounded-[32px] border border-orange-100">
            <h2 className="text-2xl font-bold text-orange-900 mb-4 flex items-center gap-3">
              <Shield className="w-6 h-6" />
              Our 14-Day Money Back Guarantee
            </h2>
            <p className="text-orange-800 leading-relaxed font-medium">
              We are so confident in our system that we offer a <strong>100% No-Questions-Asked Refund</strong> if you are not satisfied within your first 14 days. My system is built to succeed—I've removed the risk so you can focus on the results.
            </p>
          </div>
        </div>

        <div className="space-y-12">
          {steps.map((step, index) => (
            <div key={index} className="flex gap-6">
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-zinc-50 border border-zinc-100 flex items-center justify-center shadow-sm">
                {step.icon}
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">{index + 1}. {step.title}</h3>
                <p className="text-zinc-600 mb-4">{step.desc}</p>
                {step.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                    {step.options.map((opt) => (
                      <a 
                        key={opt.name}
                        href={opt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-4 rounded-xl border border-zinc-100 hover:border-red-500 hover:shadow-md transition-all group"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-zinc-900">{opt.name}</span>
                          <ExternalLink className="w-3 h-3 text-zinc-300 group-hover:text-red-500" />
                        </div>
                        <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">{opt.benefit}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-20 p-8 rounded-3xl bg-zinc-900 text-white space-y-8">
          <div>
            <h3 className="text-2xl font-bold mb-4">The Golden Rule: Not Your Keys, Not Your Bitcoin</h3>
            <p className="text-zinc-400 leading-relaxed">
              When you keep Bitcoin on an exchange (like Binance or CoinJar), the exchange actually owns the "keys" to that Bitcoin. If the exchange gets hacked or goes out of business, your Bitcoin could be lost forever.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-zinc-800">
            <div className="space-y-4">
              <h4 className="text-lg font-bold text-red-500">1. Use a Private Wallet</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                For small amounts, use a mobile wallet. For large amounts, <strong>always</strong> use a hardware wallet like <a href={ledgerAffiliateLink} className="text-white underline">Ledger</a> or <a href={trezorAffiliateLink} className="text-white underline">Trezor</a>. These devices keep your keys offline and safe from hackers.
              </p>
            </div>
            <div className="space-y-4">
              <h4 className="text-lg font-bold text-emerald-500">2. Write Down Your Seed Phrase</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Your "Seed Phrase" (12 or 24 words) is the master key to your Bitcoin. <strong>Write it down on paper</strong> and hide it in a safe place. Never store it on your phone or computer. If you lose this phrase, you lose your Bitcoin.
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-zinc-800">
            <h3 className="text-2xl font-bold mb-4 text-orange-500 flex items-center gap-2">
              <Zap className="w-6 h-6" /> Lightning Fast Daily Payouts
            </h3>
            <p className="text-zinc-400 leading-relaxed mb-6">
              Traditional banks take 3-5 business days to send your money. With Bitcoin, we pay you <strong>EVERY SINGLE DAY</strong>. Because we use the Bitcoin network, we can bypass the slow banking system and put your earnings directly into your wallet within 24 hours of your request.
            </p>
            <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl">
              <p className="text-sm text-orange-200 italic">
                "Our goal is to eventually lower payout times to as little as 15 minutes. Bitcoin makes this possible."
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-zinc-800">
            <h4 className="text-lg font-bold mb-2">Your Dashboard Payout Address</h4>
            <p className="text-zinc-500 text-sm mb-4">
              In your account settings, you'll see a field for your <strong>Bitcoin Payout Address</strong>. This is where we send your affiliate commissions. Make sure you copy this address from your private wallet (like Ledger or Trezor) and paste it into your settings so you always have full control over your earnings.
            </p>
            <button 
              onClick={() => navigate(redirect || '/dashboard/settings')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all"
            >
              {redirect ? 'Continue' : 'Update Payout Address'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
