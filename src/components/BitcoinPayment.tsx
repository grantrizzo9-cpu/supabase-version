import { useState, useEffect } from 'react';
import { Coins, ExternalLink, Loader2, Bitcoin, CheckCircle2, Copy, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';

interface BitcoinPaymentProps {
  amount: number;
  basePrice?: number;
  discountAmount?: number;
  planName: string;
  userUid: string;
  userEmail?: string | null;
  billingCycle?: string;
}

export default function BitcoinPayment({ amount, basePrice, discountAmount, planName, userUid, userEmail, billingCycle }: BitcoinPaymentProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<any[]>([]);

  // Reset loading state if user comes back via browser back button (bfcache)
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setLoading(false);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const resetPayment = () => {
    setInvoices([]);
    setError(null);
    setLoading(false);
  };

  const handleBitcoinPayment = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/btcpay/create-invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          basePrice,
          discountAmount,
          userId: userUid,
          email: userEmail,
          planName,
          billingCycle,
          redirectUrl: `${window.location.origin}/dashboard?payment=success`
        }),
      });

      const data = await response.json();
      if (data.invoices && data.invoices.length > 0) {
        setInvoices(data.invoices);
        setLoading(false);
        console.log('BitcoinPayment: Invoices created, awaiting user click');
      }
 else {
        throw new Error(data.error || 'Failed to create Bitcoin invoice');
      }
    } catch (err: any) {
      console.error('Bitcoin payment error:', err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (invoices.length > 1) {
    return (
      <div className="mt-6 pt-6 border-t border-zinc-200 space-y-4">
        <div className="p-4 bg-orange-50 border border-orange-100 rounded-2xl">
          <p className="text-xs font-bold text-orange-800 uppercase tracking-wider mb-2">Split Payment Required</p>
          <p className="text-[11px] text-orange-700 leading-relaxed">
            To activate your plan, you must complete two separate payments: one for the platform fee and one for the affiliate commission.
          </p>
        </div>

        {invoices.map((inv, idx) => (
          <div key={idx} className="space-y-3">
            <a
              href={inv.checkoutLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between p-4 bg-white border border-zinc-200 rounded-xl hover:border-zinc-900 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-zinc-50 rounded-lg group-hover:bg-zinc-100 transition-colors">
                  <Coins className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    {inv.type === 'admin' ? 'Admin Fee' : 'Affiliate Commission'}
                  </p>
                  <p className="text-lg font-black text-zinc-900">${inv.amount}</p>
                </div>
              </div>
              <ExternalLink className="w-5 h-5 text-zinc-300 group-hover:text-zinc-900 transition-colors" />
            </a>
            
            <div className="flex flex-col gap-2">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  navigator.clipboard.writeText(inv.checkoutLink);
                  alert('Payment link copied! You can now paste it into a new browser tab.');
                }}
                className="w-full py-2 bg-zinc-50 border border-zinc-100 text-zinc-500 font-bold rounded-xl hover:bg-zinc-100 transition-colors flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest shadow-sm"
              >
                <Copy className="w-3 h-3" /> Copy Link
              </button>
            </div>
          </div>
        ))}

        <p className="text-[10px] text-zinc-400 text-center italic">
          Your account will be upgraded automatically once both payments are settled.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 pt-6 border-t border-zinc-200">
      {invoices.length === 0 ? (
        <button
          onClick={handleBitcoinPayment}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-4 px-6 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Coins className="w-5 h-5 text-orange-400" />
          )}
          {loading ? 'Creating Invoice...' : 'Pay with Bitcoin'}
        </button>
      ) : (
        <button 
          onClick={resetPayment}
          className="w-full py-4 px-6 bg-zinc-100 text-zinc-600 font-bold rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> Cancel & Start Over
        </button>
      )}
      
      {invoices.length > 0 && (
        <div className="mt-6 p-6 bg-orange-50 rounded-2xl border border-orange-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center text-white">
              <Bitcoin className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-orange-900">Checkout Ready</h4>
              <p className="text-xs text-orange-700">Click below to open payment in a new tab.</p>
            </div>
          </div>
          
          <div className="space-y-4">
            {invoices.map((inv, idx) => (
              <div key={idx} className="space-y-3">
                <a
                  href={inv.checkoutLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-4 px-6 bg-orange-500 text-white font-bold rounded-xl hover:bg-orange-600 transition-all shadow-lg hover:shadow-orange-200/50 group"
                >
                  <span>Open {inv.type === 'admin' ? 'Platform Fee' : inv.type === 'affiliate' ? 'Referral Fee' : 'Payment'}</span>
                  <ExternalLink className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </a>
                
                <div className="flex flex-col gap-2">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      navigator.clipboard.writeText(inv.checkoutLink);
                      alert('Payment link copied! You can now paste it into a new browser tab.');
                    }}
                    className="w-full py-2.5 bg-white border border-orange-200 text-orange-600 font-bold rounded-xl hover:bg-orange-50 transition-colors flex items-center justify-center gap-2 text-sm shadow-sm"
                  >
                    <Copy className="w-4 h-4" /> Copy Payment Link
                  </button>
                  
                  <p className="text-[10px] text-orange-600 text-center px-4 leading-tight">
                    If the button above doesn't open, copy the link and paste it into a new tab.
                  </p>
                </div>
              </div>
            ))}
          </div>
          
          <p className="mt-4 text-[10px] text-orange-600 text-center font-medium">
            After paying, return here and click "Sync Plan" in your dashboard.
          </p>
        </div>
      )}
      
      {error && !invoices.length && (
        <div className="mt-4 p-4 bg-red-50 rounded-xl border border-red-100">
          <p className="text-xs text-red-600 text-center font-medium">{error}</p>
        </div>
      )}
      
      <p className="mt-4 text-[10px] text-zinc-400 text-center uppercase tracking-widest font-bold">
        Powered by BTCPay Server
      </p>
    </div>
  );
}
