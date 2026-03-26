import { Link, useNavigate } from 'react-router-dom';
import { Check, Zap, Star, Shield, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import Footer from '../components/Footer';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAffiliateLink } from '../hooks/useAffiliateLink';
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import PayPalPayment from '../components/PayPalPayment';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Pricing() {
  console.log('Pricing component rendering...');
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [successPlan, setSuccessPlan] = useState<string | null>(null);
  const [paypalClientId, setPaypalClientId] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'weekly'>('monthly');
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
  }, []);

  const planHierarchy: Record<string, number> = {
    'Free': 0,
    'Starter': 1,
    'Pro': 2,
    'Diamond': 3
  };

  const plans = [
    {
      name: 'Free',
      monthlyPrice: 0,
      weeklyPrice: 0,
      desc: 'Become an affiliate for free and start earning commissions.',
      features: [
        '70% Affiliate Commission',
        'Referral Dashboard',
        'Marketing Guides',
        'No Tool Access',
        'Standard Support'
      ],
      color: 'zinc',
      cta: 'Current Plan',
      isFree: true
    },
    {
      name: 'Starter',
      monthlyPrice: 49,
      weeklyPrice: 12.25,
      monthlyPaypalPlanId: import.meta.env.VITE_PAYPAL_PLAN_STARTER_MONTHLY || 'PLACEHOLDER_MONTHLY_STARTER',
      weeklyPaypalPlanId: import.meta.env.VITE_PAYPAL_PLAN_STARTER_WEEKLY || 'PLACEHOLDER_WEEKLY_STARTER',
      desc: 'Essential tools for launching your affiliate marketing business.',
      features: [
        'Website Builder',
        'AI Blog Generator',
        'AWeber Email Creator',
        'Keyword Research',
        'Ad Studio',
        '70% Affiliate Commission',
        'Email Support'
      ],
      color: 'zinc',
      cta: 'Get Started'
    },
    {
      name: 'Pro',
      monthlyPrice: 99,
      weeklyPrice: 24.75,
      monthlyPaypalPlanId: import.meta.env.VITE_PAYPAL_PLAN_PRO_MONTHLY || 'PLACEHOLDER_MONTHLY_PRO',
      weeklyPaypalPlanId: import.meta.env.VITE_PAYPAL_PLAN_PRO_WEEKLY || 'PLACEHOLDER_WEEKLY_PRO',
      desc: 'Unlock the full power of AI video creation to dominate your niche.',
      features: [
        'Everything in Website Builder',
        'AI Video Generator',
        'Video Studio',
        'Advanced Keyword Analysis',
        '70% Affiliate Commission',
        'Priority Support'
      ],
      color: 'emerald',
      cta: 'Go Pro',
      popular: true
    },
    {
      name: 'Diamond',
      monthlyPrice: 199,
      weeklyPrice: 49.75,
      monthlyPaypalPlanId: import.meta.env.VITE_PAYPAL_PLAN_DIAMOND_MONTHLY || 'PLACEHOLDER_MONTHLY_DIAMOND',
      weeklyPaypalPlanId: import.meta.env.VITE_PAYPAL_PLAN_DIAMOND_WEEKLY || 'PLACEHOLDER_WEEKLY_DIAMOND',
      desc: 'The ultimate infrastructure for serious affiliate entrepreneurs.',
      features: [
        'Everything in Pro',
        'Done-For-You Lead Funnel Setup',
        'Personalized Niche Analysis',
        '1-on-1 AI Strategy Session',
        'Unlimited* Hosted Websites',
        '75% Commission (10+ Ref)',
        'VIP Priority Support'
      ],
      color: 'blue',
      cta: 'Get Diamond'
    }
  ];

  const filteredPlans = plans.filter(plan => {
    if (!userPlan) return true; // Show all if no plan
    const planIndex = planHierarchy[plan.name] ?? -1;
    const userPlanIndex = planHierarchy[userPlan] ?? -1;
    return planIndex >= userPlanIndex;
  });

  const handleUpgrade = async (planName: string, cycle: 'monthly' | 'weekly') => {
    console.log('handleUpgrade called for plan:', planName, 'cycle:', cycle);
    if (!user) {
      console.log('User not logged in, navigating to auth');
      navigate(authLink);
      return;
    }

    setLoadingPlan(planName);
    try {
      console.log('Fetching user doc to get referrer...');
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();
      const referrer = userData?.referrer;
      console.log('User data fetched, referrer:', referrer);

      console.log('Calling /api/upgrade...');
      const response = await fetch('/api/upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planName,
          cycle,
          userUid: user.uid,
          referrer
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upgrade');
      }
      console.log('Upgrade successful.');

      setSuccessPlan(planName);
      setTimeout(() => {
        console.log('Navigating to dashboard...');
        setSuccessPlan(null);
        navigate('/dashboard');
      }, 2000);
    } catch (error: any) {
      console.error('Error upgrading plan:', error);
      alert(`Failed to upgrade: ${error.message}`);
    } finally {
      console.log('Finally block - setting loadingPlan to null');
      setLoadingPlan(null);
    }
  };

  return (
    <>
      {paypalClientId ? (
        <PayPalScriptProvider options={{ clientId: paypalClientId, vault: true, intent: 'capture' }}>
          <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
            <div className="max-w-7xl mx-auto text-center mb-20">
              <Link to={homeLink} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
                <ArrowLeft className="w-5 h-5" /> Back to Home
              </Link>
              <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight">
                Simple, Transparent <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">Pricing for Growth.</span>
              </h1>
              <p className="text-xl text-zinc-600 max-w-2xl mx-auto">
                Choose the plan that fits your ambition. All plans include our core AI engine and high-performance hosting.
              </p>
              <div className="mt-8 flex items-center justify-center gap-4">
                <span className={cn("text-sm font-bold", billingCycle === 'monthly' ? "text-zinc-900" : "text-zinc-400")}>Pay Monthly</span>
                <button 
                  onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'weekly' : 'monthly')}
                  className="relative w-14 h-8 bg-zinc-200 rounded-full transition-colors hover:bg-zinc-300"
                >
                  <div className={cn("absolute top-1 w-6 h-6 bg-white rounded-full transition-all", billingCycle === 'monthly' ? "left-1" : "left-7")} />
                </button>
                <span className={cn("text-sm font-bold", billingCycle === 'weekly' ? "text-zinc-900" : "text-zinc-400")}>Pay Weekly (4 installments)</span>
              </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
              {filteredPlans.map((plan) => {
                const price = billingCycle === 'monthly' ? plan.monthlyPrice : plan.weeklyPrice;
                const paypalPlanId = billingCycle === 'monthly' ? plan.monthlyPaypalPlanId : plan.weeklyPaypalPlanId;
                return (
                  <div 
                    key={plan.name}
                    className={cn(
                      "relative p-10 rounded-3xl bg-zinc-50 border transition-all hover:translate-y-[-8px]",
                      plan.popular ? "border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.1)]" : "border-zinc-100"
                    )}
                  >
                    {plan.popular && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-red-600 text-white text-xs font-bold uppercase tracking-widest rounded-full">
                        Most Popular
                      </div>
                    )}
                    <div className="mb-8">
                      <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                      <div className="flex items-baseline gap-1 mb-4">
                        <span className="text-4xl font-bold">${price}</span>
                        <span className="text-zinc-500">/{billingCycle === 'monthly' ? 'month' : 'week'}</span>
                      </div>
                      <p className="text-sm text-zinc-500 leading-relaxed">{plan.desc}</p>
                    </div>
                    
                    <ul className="space-y-4 mb-10">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-3 text-sm text-zinc-600">
                          <Check className="w-5 h-5 text-red-600 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    {plan.isFree ? (
                      <div className="block w-full py-4 text-center font-bold rounded-xl bg-zinc-100 text-zinc-400">
                        {userPlan === 'Free' ? 'Current Plan' : 'Included'}
                      </div>
                    ) : successPlan === plan.name ? (
                      <div className={cn(
                        "flex items-center justify-center gap-2 w-full py-4 text-center font-bold rounded-xl transition-all",
                        "bg-emerald-500 text-white"
                      )}>
                        <CheckCircle2 className="w-5 h-5" /> Upgraded!
                      </div>
                    ) : selectedPlan === plan.name ? (
                      <div className="mt-4">
                        <PayPalPayment 
                          planId={paypalPlanId}
                          amount={price.toString()}
                          onSuccess={() => handleUpgrade(plan.name, billingCycle)}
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
                          console.log('Plan selected:', plan.name, 'cycle:', billingCycle);
                          if (!user) {
                            console.log('User not logged in, navigating to auth');
                            navigate(authLink);
                          } else {
                            console.log('Setting selected plan to:', plan.name);
                            setSelectedPlan(plan.name);
                          }
                        }}
                        className={cn(
                          "block w-full py-4 text-center font-bold rounded-xl transition-all disabled:opacity-50",
                          plan.popular 
                            ? "bg-red-600 text-white hover:bg-red-700" 
                            : "bg-zinc-200 text-zinc-900 hover:bg-zinc-300"
                        )}
                      >
                        {plan.cta}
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
            <Footer />
          </div>
        </PayPalScriptProvider>
      ) : (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center p-8 bg-zinc-50 rounded-3xl border border-zinc-100">
            <h2 className="text-2xl font-bold mb-4">Payment Configuration Missing</h2>
            <p className="text-zinc-600">Please contact support or configure PayPal settings.</p>
          </div>
        </div>
      )}
    </>
  );
}
