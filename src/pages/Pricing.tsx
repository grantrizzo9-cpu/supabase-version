import { Link, useNavigate } from 'react-router-dom';
import { Check, Zap, Star, Shield, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import Footer from '../components/Footer';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Pricing() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [successPlan, setSuccessPlan] = useState<string | null>(null);
  const navigate = useNavigate();
  const authLink = useAffiliateLink('/auth');
  const homeLink = useAffiliateLink('/');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleUpgrade = async (planName: string) => {
    if (!user) {
      navigate(authLink);
      return;
    }

    setLoadingPlan(planName);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        plan: planName,
        isPaid: true
      }, { merge: true });
      
      // Update affiliate profile plan as well if needed
      await setDoc(doc(db, 'affiliateProfiles', user.uid), {
        plan: planName
      }, { merge: true });

      setSuccessPlan(planName);
      setTimeout(() => {
        setSuccessPlan(null);
        navigate('/dashboard');
      }, 2000);
    } catch (error: any) {
      console.error('Error upgrading plan:', error);
      alert(`Failed to upgrade: ${error.message}`);
    } finally {
      setLoadingPlan(null);
    }
  };
  const plans = [
    {
      name: 'Starter',
      price: '$49',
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
      price: '$99',
      desc: 'Unlock the full power of AI video creation to dominate your niche.',
      features: [
        'Everything in Starter',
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
      price: '$199',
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

  return (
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
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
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
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-zinc-500">/month</span>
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

            {successPlan === plan.name ? (
              <div className={cn(
                "flex items-center justify-center gap-2 w-full py-4 text-center font-bold rounded-xl transition-all",
                "bg-emerald-500 text-white"
              )}>
                <CheckCircle2 className="w-5 h-5" /> Upgraded!
              </div>
            ) : (
              <button 
                onClick={() => handleUpgrade(plan.name)}
                disabled={loadingPlan === plan.name}
                className={cn(
                  "block w-full py-4 text-center font-bold rounded-xl transition-all disabled:opacity-50",
                  plan.popular 
                    ? "bg-red-600 text-white hover:bg-red-700" 
                    : "bg-zinc-200 text-zinc-900 hover:bg-zinc-300"
                )}
              >
                {loadingPlan === plan.name ? 'Processing...' : plan.cta}
              </button>
            )}
          </div>
        ))}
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
  );
}
