import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BitcoinPayment from '../components/BitcoinPayment';
import { auth } from '../firebase';
import { ArrowLeft, Loader2 } from 'lucide-react';

export default function Payment() {
  const [plan, setPlan] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    console.log('Payment.tsx: Mounted');
    // App.tsx handles auth protection, so we can assume a user exists or is loading
    // We check localStorage immediately
    try {
      const pendingPlan = localStorage.getItem('pendingPlan');
      console.log('Payment.tsx: pendingPlan from localStorage', pendingPlan ? 'Found' : 'Missing');
      if (!pendingPlan) {
        console.warn('Payment.tsx: No pendingPlan found in localStorage. Redirecting to /pricing');
        navigate('/pricing');
        return;
      }
      setPlan(JSON.parse(pendingPlan));
    } catch (err) {
      console.error('Failed to parse pending plan:', err);
      setError('Invalid plan data. Please try selecting your plan again.');
      setTimeout(() => navigate('/pricing'), 3000);
    }
  }, [navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-600 font-bold mb-4">{error}</p>
        <p className="text-zinc-500 text-sm">Redirecting to pricing...</p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
        <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Preparing checkout...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <div className="max-w-md mx-auto">
        <button onClick={() => navigate('/pricing')} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
          <ArrowLeft className="w-5 h-5" /> Back to Pricing
        </button>
        
        <div className="p-10 rounded-3xl bg-zinc-50 border border-zinc-100 shadow-xl">
          <h2 className="text-2xl font-bold mb-4">Complete your purchase</h2>
          <div className="mb-6">
            <p className="text-zinc-500">Plan</p>
            <p className="text-xl font-bold">{plan.name}</p>
          </div>
          <div className="mb-8">
            <p className="text-zinc-500">Total</p>
            <p className="text-3xl font-bold">${plan.price}</p>
          </div>

          <BitcoinPayment 
            amount={plan.price}
            basePrice={plan.basePrice}
            discountAmount={plan.discountAmount}
            planName={plan.name}
            userUid={auth.currentUser?.uid || ''}
            userEmail={auth.currentUser?.email}
            billingCycle={plan.billingCycle}
          />

          <div className="mt-8 pt-8 border-t border-zinc-200">
            <p className="text-[10px] text-zinc-400 text-center mb-4">
              Having trouble? Try resetting your payment data.
            </p>
            <button 
              onClick={() => {
                localStorage.removeItem('pendingPlan');
                navigate('/pricing');
              }}
              className="w-full py-2 text-[10px] font-bold text-zinc-400 hover:text-red-600 transition-colors uppercase tracking-widest"
            >
              Reset Payment Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
