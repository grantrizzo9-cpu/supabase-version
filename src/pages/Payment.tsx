import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import PayPalPayment from '../components/PayPalPayment';
import BitcoinPayment from '../components/BitcoinPayment';
import { auth } from '../firebase';
import { ArrowLeft, Shield } from 'lucide-react';

export default function Payment() {
  const [plan, setPlan] = useState<any>(null);
  const [paypalClientId, setPaypalClientId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const pendingPlan = localStorage.getItem('pendingPlan');
    if (!pendingPlan) {
      navigate('/pricing');
      return;
    }
    setPlan(JSON.parse(pendingPlan));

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
  }, [navigate]);

  if (!plan || !paypalClientId) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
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

          <PayPalScriptProvider options={{ clientId: paypalClientId, vault: true, intent: 'capture' }}>
            <PayPalPayment 
              planId={plan.name}
              amount={plan.price.toString()}
              userUid={auth.currentUser?.uid || ''}
              credits={plan.credits}
              onSuccess={() => {
                localStorage.removeItem('pendingPlan');
                navigate('/dashboard');
              }}
              onError={(err) => alert(`Payment failed: ${err.message}`)}
            />
          </PayPalScriptProvider>

          <BitcoinPayment 
            amount={plan.price}
            planName={plan.name}
            userUid={auth.currentUser?.uid || ''}
          />
        </div>
      </div>
    </div>
  );
}
