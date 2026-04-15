import { Star, Copy, Check, Edit2, Trash2, Plus, ShieldCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth } from '../../firebase';
import { ADMIN_EMAILS } from '../../constants';

export default function AffiliateGuide() {
  const [copied, setCopied] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [links, setLinks] = useState([
    { name: 'Bitcoin (Binance)', url: 'https://www.binance.com/register?ref=HC57EWWV', id: 'binance' },
    { name: 'Bitcoin (CoinSpot)', url: 'https://www.coinspot.com.au/join/9N7UJI', id: 'coinspot' },
    { name: 'Swyftx', url: 'https://trade.swyftx.com/register/?ref=YOUR_ID', id: 'swyftx' },
    { name: 'Ledger', url: 'https://shop.ledger.com/?referral_id=YOUR_ID', id: 'ledger' },
    { name: 'Trezor', url: 'https://trezor.io/?offer_id=YOUR_ID', id: 'trezor' },
  ]);

  useEffect(() => {
    const checkAdmin = () => {
      const email = auth.currentUser?.email;
      if (email && ADMIN_EMAILS.includes(email)) {
        setIsAdmin(true);
      }
    };
    checkAdmin();
  }, []);

  const guides = [
    {
      title: "Binance ID Verification",
      steps: [
        "1. Go to Binance.com and click 'Register'.",
        "2. Create your account and log in.",
        "3. Go to your Profile icon and select 'Identification'.",
        "4. Click 'Verify' and follow instructions to upload your ID (Passport/License) and take a selfie.",
      ]
    },
    {
      title: "CoinSpot ID Verification",
      steps: [
        "1. Go to CoinSpot.com.au and click 'Register'.",
        "2. Create your account and log in.",
        "3. Click on your profile icon and select 'Account'.",
        "4. Go to the 'Verification' tab and follow the steps."
      ]
    },
    {
      title: "Swyftx ID Verification",
      steps: [
        "1. Go to Swyftx.com.au and click 'Sign Up'.",
        "2. Create your account and log in.",
        "3. Navigate to your profile settings.",
        "4. Select 'Verification' and follow the prompts."
      ]
    }
  ];

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const deleteLink = (id: string) => {
    setLinks(links.filter(link => link.id !== id));
  };

  const editLink = (id: string) => {
    alert(`Edit functionality for ${id} coming soon!`);
  };

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Affiliate Link Guide</h1>
        {isAdmin && (
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-bold">
            <Plus className="w-4 h-4" /> Add Link
          </button>
        )}
      </div>
      <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl mb-8">
        <h2 className="text-lg font-bold text-blue-900 mb-2 flex items-center gap-2">
          <Star className="w-5 h-5 text-blue-600" />
          How to get your affiliate links
        </h2>
        <p className="text-sm text-blue-800 leading-relaxed">
          To maximize your earnings, you need to replace the "YOUR_ID" placeholder in the links below with your actual affiliate ID from each platform. 
          Log into your account on each of these platforms, navigate to their "Affiliate" or "Referral" section, and copy your unique referral code or link.
        </p>
      </div>

      <div className="grid gap-6 mb-12">
        {links.map((link) => (
          <div key={link.id} className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-zinc-900">{link.name}</h3>
              {isAdmin && (
                <div className="flex gap-2">
                  <button onClick={() => editLink(link.id)} className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteLink(link.id)} className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 bg-zinc-100 p-3 rounded-lg">
              <code className="text-xs font-mono text-zinc-700 flex-1 truncate">{link.url}</code>
              <button 
                onClick={() => copyToClipboard(link.url, link.id)}
                className="p-2 hover:bg-zinc-200 rounded-lg transition-colors"
              >
                {copied === link.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-zinc-500" />}
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-2xl font-bold mb-6">ID Verification Guides</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {guides.map((guide, index) => (
          <div key={index} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
            <div className="flex items-center gap-4">
              <ShieldCheck className="text-red-500 w-8 h-8" />
              <h3 className="font-bold">{guide.title}</h3>
            </div>
            <ul className="space-y-2 text-sm text-zinc-600">
              {guide.steps.map((step, stepIndex) => (
                <li key={stepIndex}>{step}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
