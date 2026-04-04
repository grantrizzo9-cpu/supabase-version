import { Link, useNavigate } from 'react-router-dom';
import { Check, Zap, Star, Shield, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAffiliateLink } from '../hooks/useAffiliateLink';
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import PayPalPayment from './PayPalPayment';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function PricingContent({ onBack, showPayPal = true }: { onBack?: () => void, showPayPal?: boolean }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [successPlan, setSuccessPlan] = useState<string | null>(null);
  const [paypalClientId, setPaypalClientId] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'weekly' | 'monthly' | 'quarterly' | 'yearly'>('monthly');
  const navigate = useNavigate();
  const authLink = useAffiliateLink('/auth');
  const homeLink = useAffiliateLink('/');

  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setUserPlan(userDoc.data().plan || 'Starter');
        }
      }
    };
    fetchUserData();
  }, [user]);

  useEffect(() => {
    const fetchPaypalConfig = async () => {
      if (!showPayPal) return;
      try {
        const response = await fetch('/api/config/paypal');
        const data = await response.json();
        setPaypalClientId(data.clientId);
      } catch (err) {
        console.error('Failed to fetch PayPal config:', err);
      }
    };
    fetchPaypalConfig();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, [showPayPal]);

  const baseCredits = {
    starter: 150,
    pro: 750,
    diamond: 1500
  };

  const plans = {
    weekly: [
      { name: 'Starter Weekly', price: 4.95, credits: baseCredits.starter / 4, desc: 'Basic access for 1 week.', features: ['1 week access', 'Website Builder', 'Domain Registrar Details', 'Basic AI Content', 'Email Support'], color: 'zinc', cta: 'Get Weekly', type: 'subscription' },
      { name: 'Pro Weekly', price: 13, credits: baseCredits.pro / 4, desc: 'Advanced access for 1 week.', features: ['1 week access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Pro AI Tools', 'Lead Nurturing', 'Video Scripts', 'Email Support'], color: 'emerald', cta: 'Get Weekly', type: 'subscription' },
      { name: 'Diamond Weekly', price: 26, credits: baseCredits.diamond / 4, desc: 'Ultimate access for 1 week.', features: ['1 week access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Full AI Tools', 'Priority Support', 'Live Chat', 'Advanced Analytics', 'Custom Domains'], color: 'blue', cta: 'Get Weekly', type: 'subscription' }
    ],
    monthly: [
      { name: 'Starter Monthly', price: 10, credits: baseCredits.starter, desc: 'Basic monthly access.', features: ['1 month access', 'Website Builder', 'Domain Registrar Details', 'Basic AI Content', 'Email Support'], color: 'zinc', cta: 'Get Monthly', type: 'subscription' },
      { name: 'Pro Monthly', price: 49, credits: baseCredits.pro, desc: 'Advanced monthly access.', features: ['1 month access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Pro AI Tools', 'Lead Nurturing', 'Video Scripts', 'Email Support'], color: 'emerald', cta: 'Get Monthly', type: 'subscription' },
      { name: 'Diamond Monthly', price: 99, credits: baseCredits.diamond, desc: 'Ultimate monthly access.', features: ['1 month access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Full AI Tools', 'Priority Support', 'Live Chat', 'Advanced Analytics', 'Custom Domains'], color: 'blue', cta: 'Get Monthly', type: 'subscription' }
    ],
    quarterly: [
      { name: 'Starter 3 Months', price: 27, credits: baseCredits.starter * 3, desc: 'Save 10% on 3 months.', features: ['3 months access', 'Website Builder', 'Domain Registrar Details', 'Basic AI Content', 'Email Support'], color: 'zinc', cta: 'Get 3 Months', type: 'subscription' },
      { name: 'Pro 3 Months', price: 133, credits: baseCredits.pro * 3, desc: 'Save 10% on 3 months.', features: ['3 months access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Pro AI Tools', 'Lead Nurturing', 'Video Scripts', 'Email Support'], color: 'emerald', cta: 'Get 3 Months', type: 'subscription' },
      { name: 'Diamond 3 Months', price: 268, credits: baseCredits.diamond * 3, desc: 'Save 10% on 3 months.', features: ['3 months access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Full AI Tools', 'Priority Support', 'Live Chat', 'Advanced Analytics', 'Custom Domains'], color: 'blue', cta: 'Get 3 Months', type: 'subscription' }
    ],
    yearly: [
      { name: 'Starter 12 Months', price: 90, credits: baseCredits.starter * 12, desc: 'Save 25% on 12 months.', features: ['12 months access', 'Website Builder', 'Domain Registrar Details', 'Basic AI Content', 'Email Support'], color: 'zinc', cta: 'Get 12 Months', type: 'subscription' },
      { name: 'Pro 12 Months', price: 441, credits: baseCredits.pro * 12, desc: 'Save 25% on 12 months.', features: ['12 months access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Pro AI Tools', 'Lead Nurturing', 'Video Scripts', 'Email Support'], color: 'emerald', cta: 'Get 12 Months', type: 'subscription' },
      { name: 'Diamond 12 Months', price: 891, credits: baseCredits.diamond * 12, desc: 'Save 25% on 12 months.', features: ['12 months access', 'Website Builder', 'Domain Registrar Details', 'Hosting Access', 'Full AI Tools', 'Priority Support', 'Live Chat', 'Advanced Analytics', 'Custom Domains'], color: 'blue', cta: 'Get 12 Months', type: 'subscription' }
    ]
  };

  const filteredPlans = plans[billingCycle];

  return (
    <>
      {showPayPal && paypalClientId ? (
        <PayPalScriptProvider options={{ clientId: paypalClientId, vault: true, intent: 'capture' }}>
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
                Simple, Transparent <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">Pricing for Growth.</span>
              </h1>
              <p className="text-xl text-zinc-600 max-w-2xl mx-auto">
                Choose the plan that fits your ambition. All plans include our core AI engine and high-performance hosting.
              </p>
              <div className="mt-12 flex justify-center">
                <div className="bg-zinc-100 p-1 rounded-full flex gap-1">
                  {(['weekly', 'monthly', 'quarterly', 'yearly'] as const).map((cycle) => (
                    <button
                      key={cycle}
                      onClick={() => setBillingCycle(cycle)}
                      className={cn(
                        "px-6 py-2 rounded-full text-sm font-bold capitalize transition-all",
                        billingCycle === cycle ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"
                      )}
                    >
                      {cycle} {cycle === 'quarterly' ? '(-10%)' : cycle === 'yearly' ? '(-30%)' : ''}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-8 flex flex-col items-center justify-center gap-4">
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                  <Shield size={16} />
                  <span className="text-xs font-bold uppercase tracking-widest">14-Day Money Back Guarantee</span>
                </div>
                <span className="text-sm font-bold text-zinc-900">Prepaid Credits & Diamond Plans</span>
              </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
              {filteredPlans.map((plan) => {
                return (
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
                        <span className="text-zinc-500">{plan.type === 'subscription' ? '/cycle' : ''}</span>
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

                    {successPlan === plan.name ? (
                      <div className={cn(
                        "flex items-center justify-center gap-2 w-full py-4 text-center font-bold rounded-xl transition-all",
                        "bg-emerald-500 text-white"
                      )}>
                        <CheckCircle2 className="w-5 h-5" /> Purchased!
                      </div>
                    ) : selectedPlan === plan.name ? (
                      <div className="mt-4">
                        <PayPalPayment 
                          planId={plan.name}
                          amount={plan.price.toString()}
                          userUid={user?.uid || ''}
                          credits={plan.credits}
                          onSuccess={() => {
                            setSuccessPlan(plan.name);
                            setSelectedPlan(null);
                            navigate('/dashboard');
                          }}
                          onError={(err) => alert(`Payment failed: ${err.message}`)}
                        />
                        <button 
                          onClick={() => setSelectedPlan(null)}
                          className="w-full mt-2 text-xs text-zinc-500 hover:text-zinc-900 underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => {
                          if (!user) {
                            navigate('/auth?mode=signup&redirect=/pricing');
                          } else {
                            setSelectedPlan(plan.name);
                          }
                        }}
                        className={cn(
                          "block w-full py-4 text-center font-bold rounded-xl transition-all disabled:opacity-50",
                          !user ? "bg-zinc-200 text-zinc-900 hover:bg-zinc-300" : "bg-red-600 text-white hover:bg-red-700"
                        )}
                      >
                        {!user ? 'Join to Access' : plan.cta}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="max-w-3xl mx-auto mt-32 p-10 rounded-3xl bg-zinc-50 border border-zinc-100 text-center">
              <Shield className="w-12 h-12 text-red-600 mx-auto mb-6" />
              <h3 className="text-2xl font-bold mb-4">Secure Payment with PayPal</h3>
              <p className="text-zinc-600 mb-8">
                We use PayPal for all subscriptions to ensure your security and provide easy management of your billing.
              </p>
              <div className="flex items-center justify-center gap-8 opacity-50 grayscale">
                <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" alt="PayPal" className="h-8" />
              </div>
            </div>
          </div>
        </PayPalScriptProvider>
      ) : (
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
              Simple, Transparent <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">Pricing for Growth.</span>
            </h1>
            <p className="text-xl text-zinc-600 max-w-2xl mx-auto">
              Choose the plan that fits your ambition. All plans include our core AI engine and high-performance hosting.
            </p>
          </div>

          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            {filteredPlans.map((plan) => (
              <div 
                key={plan.name}
                className="relative p-10 rounded-3xl bg-zinc-50 border border-zinc-100 transition-all"
              >
                <div className="mb-8">
                  <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-4xl font-bold">${plan.price}</span>
                    <span className="text-zinc-500">{plan.type === 'subscription' ? '/cycle' : ''}</span>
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

                <button 
                  onClick={() => navigate('/auth?mode=signup&redirect=/pricing')}
                  className="block w-full py-4 text-center font-bold rounded-xl transition-all bg-zinc-900 text-white hover:bg-zinc-800"
                >
                  Join to Access
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
