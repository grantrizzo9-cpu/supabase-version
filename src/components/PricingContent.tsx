import { Link, useNavigate } from 'react-router-dom';
import { Check, Zap, Star, Shield, CheckCircle2, ArrowLeft, Coins } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function PricingContent({ onBack, forcedReferrer, forcedReferrerLevel }: { onBack?: () => void, forcedReferrer?: string, forcedReferrerLevel?: number }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [userLevel, setUserLevel] = useState<number>(0);
  const [referrerLevel, setReferrerLevel] = useState<number>(forcedReferrerLevel !== undefined ? forcedReferrerLevel : 99); // Default to all levels if no referrer
  const navigate = useNavigate();
  const authLink = useAffiliateLink('/auth');
  const homeLink = useAffiliateLink('/');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserPlan(data.plan || 'Free');
          setUserLevel(data.level || 0);
        }
      } else {
        setUserPlan(null);
        setUserLevel(0);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch referrer's level to restrict advertised plans
  useEffect(() => {
    if (forcedReferrerLevel !== undefined) {
      setReferrerLevel(forcedReferrerLevel);
      return;
    }

    const fetchReferrerLevel = async () => {
      let potentialUsername = forcedReferrer;
      
      if (!potentialUsername) {
        const pathParts = window.location.pathname.split('/');
        potentialUsername = pathParts[1];
      }
      
      if (potentialUsername && !['auth', 'dashboard', 'pricing', 'blog', 'payment'].includes(potentialUsername)) {
        try {
          const { collection, query, where, getDocs } = await import('firebase/firestore');
          const q = query(collection(db, 'users'), where('username', '==', potentialUsername.toLowerCase()));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            const referrerData = snapshot.docs[0].data();
            setReferrerLevel(referrerData.level || 1); // Default to level 1 if not set
          }
        } catch (err) {
          console.error('Error fetching referrer level:', err);
        }
      }
    };
    fetchReferrerLevel();
  }, [forcedReferrer, forcedReferrerLevel]);

  const baseDailyRates = [
    { level: 1, name: 'Starter', daily: 5, credits: 50, color: 'zinc', features: ['70% Affiliate Commission', 'Automated First 3 Referrals', '1 Website Builder', 'Basic AI Content', 'Email Support', 'Daily Bitcoin Payouts'] },
    { level: 2, name: 'Basic', daily: 19, credits: 150, color: 'emerald', features: ['75% Affiliate Commission', 'Automated First 3 Referrals', '3 Website Builders', 'Standard AI Tools', 'Domain Registrar Details', 'Daily Bitcoin Payouts'] },
    { level: 3, name: 'Pro', daily: 99, credits: 1200, color: 'purple', features: ['77.5% Affiliate Commission', 'Automated First 3 Referrals', '25 Website Builders', 'Full AI Suite', 'Priority Support', 'Daily Bitcoin Payouts'] },
    { level: 4, name: 'Diamond', daily: 249, credits: 3000, color: 'orange', features: ['80% Affiliate Commission', 'Automated First 3 Referrals', '100 Website Builders', 'Advanced Analytics', 'Live Chat Support', 'Custom Domains', 'Daily Bitcoin Payouts'] },
    { level: 5, name: 'Elite', daily: 499, credits: 7500, color: 'red', features: ['85% Affiliate Commission', 'Automated First 3 Referrals', 'Video Generator', 'Multi-level Placement ($5, $19, $99, $249)', 'Profit Mode Payout Protection', 'Next-in-Line Upgrade Queue', 'Unlimited Websites', 'Daily Bitcoin Payouts'] },
    { level: 6, name: 'Franchise', daily: 999, credits: 25000, color: 'blue', features: ['90% Affiliate Commission', 'Automated First 3 Referrals', 'Video Generator', 'Full Agency White-label', 'Priority Rotator Placement', 'Unlimited Sub-accounts', 'Business-in-a-Box Setup', 'Daily Bitcoin Payouts', 'Priority Infrastructure'] }
  ];

  const getMultiplier = (cycle: string) => {
    switch (cycle) {
      case 'daily': return 1;
      case 'weekly': return 7;
      case 'monthly': return 30;
      default: return 1;
    }
  };

  const getDiscount = (cycle: string) => {
    switch (cycle) {
      case 'daily': return 0;
      case 'weekly': return 0.10; // 10% discount
      case 'monthly': return 0.30; // 30% discount
      default: return 0;
    }
  };

  const currentPlans = baseDailyRates.map(base => {
    const multiplier = getMultiplier(billingCycle);
    const discount = getDiscount(billingCycle);
    const rawPrice = base.daily * multiplier;
    const finalPrice = Number((rawPrice * (1 - discount)).toFixed(2));
    const dynamicName = `${base.name} ${billingCycle.charAt(0).toUpperCase() + billingCycle.slice(1)}`;
    
    return {
      ...base,
      name: dynamicName,
      price: finalPrice,
      basePrice: rawPrice,
      discountAmount: Number((rawPrice * discount).toFixed(2)),
      desc: `${billingCycle.charAt(0).toUpperCase() + billingCycle.slice(1)} access.`,
      cta: `Get ${dynamicName}`,
      type: 'subscription'
    };
  });

  const filteredPlans = currentPlans.filter(plan => {
    // 1. Don't show current plan
    if (plan.name === userPlan) return false;
    
    // 2. If user is Franchise (level 6), show all plans
    if (userLevel === 6) return true;
    
    // 3. Otherwise, show plans at or below user's level (or referrer's level)
    const effectiveLevel = userLevel > 0 ? userLevel : referrerLevel;
    return plan.level <= effectiveLevel;
  });

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <div className="max-w-7xl mx-auto text-center mb-20">
        {onBack ? (
          <button onClick={onBack} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
            <ArrowLeft className="w-5 h-5" /> Back
          </button>
        ) : (
          <Link to={homeLink} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
            <ArrowLeft className="w-5 h-5" /> Back to Home
          </Link>
        )}
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight">
          Unlock Your <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">Earning Potential.</span>
        </h1>
        
        <div className="bg-red-600 text-white p-4 rounded-2xl mb-8 font-bold text-lg shadow-lg animate-pulse">
          🔥 ONE-TIME OFFER: Get 10% off Weekly or 30% off Monthly plans! 
          <span className="block text-sm font-normal mt-1">If you miss this, discounts revert to 2.5% and 5% forever. Don't miss out!</span>
        </div>

        <p className="text-xl text-zinc-600 max-w-2xl mx-auto">
          Choose the infrastructure that powers your success. Pay with Bitcoin for total privacy and zero restrictions.
        </p>
        <div className="mt-12 flex justify-center">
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
                {cycle} {cycle === 'weekly' ? '(-10%)' : cycle === 'monthly' ? '(-30%)' : ''}
              </button>
            ))}
          </div>
        </div>
        
        {referrerLevel < 99 && (
          <div className="mt-6 inline-flex flex-col items-center gap-2">
            <div className="px-4 py-2 bg-zinc-100 text-zinc-500 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2">
              <Shield size={14} /> Showing plans authorized by your referrer
            </div>
            {user?.email === 'rentapog@gmail.com' && (
              <div className="text-[10px] font-mono text-zinc-400">
                Debug: Referrer Level resolved to {referrerLevel}, User Plan: {userPlan}, User Level: {userLevel}
              </div>
            )}
          </div>
        )}
        <div className="mt-8 flex flex-col items-center justify-center gap-6">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex items-center gap-2 px-6 py-3 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100 shadow-sm">
              <Shield size={18} />
              <span className="text-sm font-bold uppercase tracking-widest">14-Day Money Back Guarantee</span>
            </div>
            <div className="flex items-center gap-2 px-6 py-3 bg-orange-50 text-orange-600 rounded-full border border-orange-100 shadow-sm">
              <Coins size={18} />
              <span className="text-sm font-bold uppercase tracking-widest">Free Bitcoin Setup Guide Included</span>
            </div>
          </div>
          <p className="text-sm text-zinc-500 max-w-xl italic">
            "We're so confident in our system that if you're not satisfied with the results, we'll give you a full refund. No complaints, just results."
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredPlans.map((plan) => (
          <div 
            key={plan.name}
            className={cn(
              "relative p-10 rounded-3xl bg-zinc-50 border transition-all hover:translate-y-[-8px]",
              "border-zinc-100"
            )}
          >
            <div className="mb-8">
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-4xl font-bold">${plan.price}</span>
                <span className="text-zinc-500">/{billingCycle}</span>
              </div>
              {plan.discountAmount > 0 && (
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs text-zinc-400 line-through">${plan.basePrice}</span>
                  <span className="text-xs font-bold text-emerald-600">Save ${plan.discountAmount}</span>
                </div>
              )}
              <div className="flex items-center gap-2 mb-4">
                <div className="px-2 py-1 rounded bg-orange-100 text-orange-700 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Coins size={10} /> Bitcoin Accepted
                </div>
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed">{plan.desc}</p>
            </div>
            
            <ul className="space-y-4 mb-10">
              {plan.features.map((feature: string) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-zinc-600">
                  <Check className="w-5 h-5 text-red-600 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>

            {plan.level === 6 && (
              <div className="mb-8 p-4 bg-blue-50 rounded-2xl border border-blue-100">
                <div className="flex items-center gap-2 text-blue-700 font-bold text-xs uppercase tracking-wider mb-2">
                  <Star className="w-4 h-4" />
                  Franchise Advantage
                </div>
                <p className="text-[11px] text-blue-600 leading-relaxed text-left">
                  As a Franchise member, you keep <strong>90% of every sale</strong>. 
                  Plus, you receive <strong>every second referral</strong> from your entire downline, 
                  just like the platform owner. The system also gets you your first 3 referrals at every level.
                </p>
              </div>
            )}

            <button 
              onClick={() => {
                // Store plan selection in localStorage
                localStorage.setItem('pendingPlan', JSON.stringify({
                  name: plan.name,
                  price: plan.price,
                  basePrice: plan.basePrice,
                  discountAmount: plan.discountAmount,
                  credits: plan.credits,
                  level: plan.level,
                  billingCycle: billingCycle
                }));
                // Always route through auth to satisfy "Join Up" requirement
                const authUrl = authLink.includes('?') 
                  ? `${authLink}&mode=signup&redirect=/payment`
                  : `${authLink}?mode=signup&redirect=/payment`;
                navigate(authUrl);
              }}
              className="block w-full py-4 text-center font-bold rounded-xl transition-all bg-red-600 text-white hover:bg-red-700"
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
