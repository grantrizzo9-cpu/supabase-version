import { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Check, Coins, Zap, Star, Shield, ArrowRight, RefreshCw, ArrowLeft } from 'lucide-react';
import { PLAN_QUOTAS, PlanType, getBasePlan } from '../../constants';
import { auth, db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Plans() {
  const { userPlan } = useOutletContext<{ userPlan: string | null }>();
  const [billingCycle, setBillingCycle] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const navigate = useNavigate();

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [manualInvoiceId, setManualInvoiceId] = useState('');
  const [activeDiscount, setActiveDiscount] = useState<any>(null);

  useEffect(() => {
    const fetchDiscount = async () => {
      const docRef = doc(db, 'settings', 'activeDiscount');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        if (data.active && data.expiresAt.toDate() > new Date()) {
          setActiveDiscount(data);
        }
      }
    };
    fetchDiscount();
  }, []);

  const baseUserPlan = getBasePlan(userPlan);

  if (userPlan === null) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-white text-zinc-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600 mb-4"></div>
        <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Loading Plans...</p>
      </div>
    );
  }

  const handleSyncPayments = async (invoiceIdOverride?: string) => {
    if (!auth.currentUser) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const response = await fetch('/api/btcpay/sync-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: auth.currentUser.uid,
          email: auth.currentUser.email,
          invoiceId: invoiceIdOverride || (manualInvoiceId.trim() || undefined)
        })
      });
      const data = await response.json();
      if (data.success) {
        setSyncMessage({ type: 'success', text: data.message });
        if (invoiceIdOverride || manualInvoiceId.trim()) setManualInvoiceId('');
      } else {
        setSyncMessage({ type: 'error', text: data.message });
      }
    } catch (err) {
      setSyncMessage({ type: 'error', text: 'Failed to sync payments. Please try again later.' });
    } finally {
      setSyncing(false);
    }
  };


  const getPrice = (price: number) => {
    let multiplier = 1;
    let discountPercent = 0;

    if (billingCycle === 'weekly') {
        multiplier = 7;
        discountPercent = activeDiscount?.discount || 0.025;
    }
    if (billingCycle === 'monthly') {
        multiplier = 30;
        discountPercent = activeDiscount?.monthlyDiscount || 0.05;
    }
    
    const baseTotal = price * multiplier;
    const discount = Math.round(baseTotal * discountPercent * 100) / 100;
    
    return {
      total: Math.round((baseTotal - discount) * 100) / 100,
      base: Math.round(baseTotal * 100) / 100,
      discount: discount
    };
  };

  const plans = Object.entries(PLAN_QUOTAS)
    .filter(([name]) => {
      if (name === 'Free') return false;
      if (billingCycle === 'daily') return name !== baseUserPlan;
      return true; // Show all plans for weekly/monthly
    })
    .map(([name, data]) => {
      const pricing = getPrice(data.price);
      return {
        name,
        ...data,
        displayPrice: pricing.total,
        basePrice: pricing.base,
        discountAmount: pricing.discount,
        features: [
          `${data.websites} Website${data.websites === 1 ? '' : 's'}`,
          `${data.blogs} AI Blog Posts`,
          `${data.keywords} Keyword Research`,
          `${data.ads} Marketing Ads`,
          `${data.videos} AI Videos`,
          'NVMe Edge Hosting',
          'Free SSL Certificates',
          '24/7 Expert Support',
          ...(name === 'Elite' ? [
            'White-label Business System',
            'Reseller Dashboard Access',
            'Custom Subdomain System',
            'Priority Infrastructure'
          ] : []),
          ...(name === 'Franchise' ? [
            'Full Agency White-label',
            'Unlimited Client Sub-accounts',
            'Custom Branding & Logo',
            'Direct API Access',
            'Dedicated Account Manager',
            'Business-in-a-Box Setup'
          ] : [])
        ]
      };
    });

  const handlePlanSelect = (plan: any) => {
    localStorage.setItem('pendingPlan', JSON.stringify({
      name: plan.name,
      price: plan.displayPrice,
      basePrice: plan.basePrice,
      discountAmount: plan.discountAmount,
      credits: plan.credits || 0,
      level: plan.level,
      billingCycle: billingCycle
    }));
    navigate('/payment');
  };

  return (
    <div className="space-y-10">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-zinc-900">Choose Your Plan</h1>
        <p className="text-zinc-500 max-w-2xl mx-auto">
          Upgrade your account to unlock powerful AI tools and high-performance infrastructure.
          Current Plan: <span className="text-red-600 font-bold">{userPlan || 'Free'}</span>
        </p>

        <div className="flex flex-col items-center gap-4 pt-4">
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => handleSyncPayments()}
              disabled={syncing}
              className="inline-flex items-center gap-3 px-6 py-3 bg-zinc-900 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all hover:bg-zinc-800 disabled:opacity-50 shadow-lg"
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Checking Payments...' : 'Check Payment Status'}
            </button>
            {syncMessage && (
              <div className={cn(
                "max-w-md text-center p-4 rounded-2xl border text-xs font-medium leading-relaxed shadow-sm",
                syncMessage.type === 'success' 
                  ? "bg-emerald-50 border-emerald-100 text-emerald-700" 
                  : "bg-red-50 border-red-100 text-red-700"
              )}>
                {syncMessage.text}
              </div>
            )}
          </div>

          <button 
            onClick={() => setShowDebug(!showDebug)}
            className="text-[10px] text-zinc-400 hover:text-zinc-600 font-bold uppercase tracking-widest transition-colors"
          >
            {showDebug ? 'Hide Diagnostic Data' : 'Show Diagnostic Data'}
          </button>

          {showDebug && (
            <div className="w-full max-w-md p-6 bg-zinc-50 border border-zinc-200 rounded-2xl text-left space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-200 pb-2">System Info</p>
              <div className="grid grid-cols-2 gap-y-2 text-[11px]">
                <span className="text-zinc-500">User ID:</span>
                <span className="font-mono text-zinc-900 break-all">{auth.currentUser?.uid}</span>
                <span className="text-zinc-500">Email:</span>
                <span className="font-mono text-zinc-900 break-all">{auth.currentUser?.email}</span>
                <span className="text-zinc-500">Current Plan:</span>
                <span className="font-bold text-zinc-900 uppercase">{userPlan || 'Free'}</span>
              </div>

              <div className="pt-4 border-t border-zinc-200 space-y-2">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Manual Invoice Sync</p>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    placeholder="Enter Invoice ID (e.g. PZQa...)"
                    value={manualInvoiceId}
                    onChange={(e) => setManualInvoiceId(e.target.value)}
                    className="flex-1 bg-white border border-zinc-200 rounded-lg px-3 py-2 text-[11px] focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={() => handleSyncPayments()}
                    disabled={syncing || !manualInvoiceId.trim()}
                    className="px-3 py-2 bg-zinc-900 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest disabled:opacity-50"
                  >
                    Sync
                  </button>
                </div>
                <p className="text-[9px] text-zinc-400 italic">
                  Use this if you paid while logged into a different account or if the automatic sync fails.
                </p>
              </div>

            <div className="pt-2 border-t border-zinc-200 flex flex-col gap-2">
              <p className="text-[10px] text-zinc-400 italic leading-relaxed">
                If you paid while logged into a different account, the sync will not find your payment. 
                Ensure the email above matches your payment receipt.
              </p>
              <button 
                onClick={() => window.location.reload()}
                className="text-[10px] text-red-600 hover:text-red-700 font-bold uppercase tracking-widest text-center pt-2 border-t border-zinc-100"
              >
                Force Page Refresh
              </button>
            </div>
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-center">
          <div className="bg-zinc-100 p-1 rounded-full flex gap-1">
            {(['daily', 'weekly', 'monthly'] as const).map((cycle) => (
              <button
                key={cycle}
                onClick={() => setBillingCycle(cycle)}
                className={cn(
                  "px-6 py-2 rounded-full text-sm font-bold capitalize transition-all",
                  billingCycle === cycle ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"
                )}
              >
                {cycle} {cycle === 'weekly' ? '(-2.5%)' : cycle === 'monthly' ? '(-5%)' : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <motion.div
            key={plan.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "p-8 rounded-3xl bg-zinc-50 border transition-all group relative",
              plan.name === 'Franchise' 
                ? "border-blue-500 shadow-xl shadow-blue-500/10 bg-gradient-to-b from-blue-50/50 to-white" 
                : "border-zinc-100 hover:border-red-600 shadow-sm hover:shadow-md"
            )}
          >
            {plan.name === 'Franchise' && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-blue-600 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full shadow-lg z-10">
                Ultimate Tier
              </div>
            )}
            <div className="mb-8">
              <h3 className={cn(
                "text-xl font-bold mb-2",
                plan.name === 'Franchise' ? "text-blue-900" : "text-zinc-900"
              )}>{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-3xl font-bold">${plan.displayPrice}</span>
                <span className="text-zinc-500 text-sm">/{billingCycle}</span>
              </div>
              {plan.discountAmount > 0 && (
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs text-zinc-400 line-through">${plan.basePrice}</span>
                  <span className="text-xs font-bold text-emerald-600">Save ${plan.discountAmount}</span>
                </div>
              )}
            </div>

            <ul className="space-y-4 mb-10">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-zinc-600">
                  <Check className="w-5 h-5 text-red-600 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePlanSelect(plan)}
              className={cn(
                "w-full py-4 font-bold rounded-xl transition-all flex items-center justify-center gap-2 group",
                plan.name === 'Franchise' 
                  ? "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20" 
                  : "bg-zinc-900 text-white hover:bg-red-600"
              )}
            >
              {PLAN_QUOTAS[baseUserPlan as PlanType]?.level < plan.level ? 'Upgrade Now' : 'Downgrade Now'}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>

            {plan.name === 'Franchise' && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-2xl space-y-2">
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest flex items-center gap-2">
                  <Star className="w-3 h-3 fill-blue-600" />
                  Franchise Advantage
                </p>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  Keep <strong>90% of every sale</strong>. Receive every second referral from your entire downline. Full agency white-labeling included.
                </p>
              </div>
            )}

            {plan.name === 'Elite' && (
              <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl space-y-2">
                <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Business Recommendation</p>
                <p className="text-[11px] text-red-800 leading-relaxed">
                  Start your own SaaS business with this plan! We recommend selling your own sub-packages at <strong>$49/mo</strong> or <strong>$99/mo</strong> to your clients.
                </p>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <div className="p-8 rounded-3xl bg-zinc-900 text-white flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center">
            <Shield className="w-8 h-8 text-red-500" />
          </div>
          <div>
            <h3 className="text-xl font-bold mb-1">14-Day Money Back Guarantee</h3>
            <p className="text-zinc-400 text-sm">Not satisfied? We'll refund your payment, no questions asked.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 px-6 py-3 bg-white/5 rounded-xl border border-white/10">
          <Coins className="text-orange-400" />
          <span className="font-bold">Bitcoin Payments Only</span>
        </div>
      </div>
    </div>
  );
}
