import { ArrowLeft, CreditCard, Smartphone, ShieldCheck, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function CryptoGuide() {
  const navigate = useNavigate();
  const [bitcoinAffiliateLink, setBitcoinAffiliateLink] = useState('https://www.binance.com/register?ref=HC57EWWV');
  const [coinjarAffiliateLink, setCoinjarAffiliateLink] = useState('https://invite.coinjar.com/EIvL/join?af_referral_uid=user_19683343');
  const [swyftxAffiliateLink, setSwyftxAffiliateLink] = useState('https://trade.swyftx.com/register/?ref=grantrizzoli2');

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
      .catch(err => console.error('Error fetching public settings:', err));
  }, []);

  const steps = [
    {
      title: "Choose a Reliable Exchange",
      desc: "Reputable exchanges with low to zero fees for buying Bitcoin.",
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
      desc: "Complete the KYC (Know Your Customer) process. You'll need your Driver's License or Passport.",
      icon: <Smartphone className="w-6 h-6 text-blue-500" />
    },
    {
      title: "Deposit AUD via PayID",
      desc: "Use your bank's app to send money to the exchange's PayID. It's usually instant.",
      icon: <CreditCard className="w-6 h-6 text-red-500" />
    },
    {
      title: "Buy Bitcoin (BTC)",
      desc: "Once your AUD arrives, search for BTC and click 'Buy'.",
      icon: <div className="w-6 h-6 flex items-center justify-center font-bold text-orange-500">₿</div>
    }
  ];

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>

        <h1 className="text-4xl md:text-6xl font-bold mb-6">How to Buy Bitcoin</h1>
        <p className="text-xl text-zinc-600 mb-12">Follow this simple guide to get Bitcoin with zero fees and instant access.</p>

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

        <div className="mt-20 p-8 rounded-3xl bg-zinc-900 text-white">
          <h3 className="text-2xl font-bold mb-4">Why use Bitcoin?</h3>
          <p className="text-zinc-400 leading-relaxed mb-8">
            Bitcoin allows for global, instant, and low-fee payments. By using Bitcoin, you maintain full control over your funds, and our affiliates get paid faster without the delays of traditional banking.
          </p>
          <div className="pt-8 border-t border-zinc-800">
            <h4 className="text-lg font-bold mb-2">Need a more detailed walkthrough?</h4>
            <p className="text-zinc-500 text-sm mb-4">If you're new to computers or phones, we have a special beginner's guide that explains everything from how to click a mouse to how to safely copy and paste your Bitcoin address.</p>
            <button 
              onClick={() => navigate('/dashboard/guides')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all"
            >
              View Beginner's Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
