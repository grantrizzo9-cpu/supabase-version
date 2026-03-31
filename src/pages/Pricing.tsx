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
import SEO from '../components/SEO';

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

  const plans = [
    {
      name: '90 Credits',
      price: 9.95,
      credits: 90,
      desc: 'Perfect for quick AI tasks and small projects.',
      features: ['90 AI Credits', 'One-time purchase', 'No expiration'],
      color: 'zinc',
      cta: 'Buy 90 Credits',
      type: 'prepaid'
    },
    {
      name: '300 Credits',
      price: 29.95,
      credits: 300,
      desc: 'Great value for regular AI content creation.',
      features: ['300 AI Credits', 'One-time purchase', 'No expiration'],
      color: 'emerald',
      cta: 'Buy 300 Credits',
      type: 'prepaid'
    },
    {
      name: 'Diamond Monthly',
      price: 99,
      credits: 1500,
      desc: 'The ultimate infrastructure for serious affiliate entrepreneurs.',
      features: ['1500 AI Credits', 'Monthly billing', 'Full AI Content Access'],
      color: 'blue',
      cta: 'Get Diamond',
      type: 'subscription'
    },
    {
      name: 'Diamond Weekly',
      price: 27.95,
      credits: 375,
      desc: 'The ultimate infrastructure, paid weekly.',
      features: ['375 AI Credits / week', 'Weekly billing', 'Full AI Content Access'],
      color: 'blue',
      cta: 'Get Diamond Weekly',
      type: 'subscription'
    }
  ];

  const filteredPlans = plans;

  const handlePurchase = async (plan: any) => {
    console.log('handlePurchase called for plan:', plan);
    if (!user) {
      navigate(authLink);
      return;
    }

    setLoadingPlan(plan.name);
    try {
      const response = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planName: plan.name,
          amount: plan.price.toString(),
          credits: plan.credits,
          type: plan.type
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create order');
      }
      
      const order = await response.json();
      
      // After order creation, we need to capture it.
      // The current PayPalPayment component seems to handle the capture internally.
      // I need to see how PayPalPayment is implemented.
    } catch (error: any) {
      console.error('Error purchasing:', error);
      alert(`Failed to purchase: ${error.message}`);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <>
      <SEO 
        title="Pricing Plans - Affordable AI Infrastructure"
        description="Choose the perfect plan for your affiliate business. From prepaid credits to Diamond subscriptions, Rizzosai offers scalable infrastructure and AI tools for every budget."
        keywords="Rizzosai pricing, affiliate marketing tools cost, AI content generator pricing, Diamond plan, prepaid AI credits"
      />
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
              <div className="mt-8 flex flex-col items-center justify-center gap-4">
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                  <Shield size={16} />
                  <span className="text-xs font-bold uppercase tracking-widest">14-Day Money Back Guarantee</span>
                </div>
                <span className="text-sm font-bold text-zinc-900">Prepaid Credits & Diamond Plans</span>
              </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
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
                            navigate(authLink);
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
