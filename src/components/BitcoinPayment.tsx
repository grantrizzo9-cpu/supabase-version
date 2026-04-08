import { useState, useEffect } from 'react';
import { Coins, ExternalLink, Loader2 } from 'lucide-react';

interface BitcoinPaymentProps {
  amount: number;
  basePrice?: number;
  discountAmount?: number;
  planName: string;
  userUid: string;
  userEmail?: string | null;
}

export default function BitcoinPayment({ amount, basePrice, discountAmount, planName, userUid, userEmail }: BitcoinPaymentProps) {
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
          redirectUrl: `${window.location.origin}/dashboard?payment=success`
        }),
      });

      const data = await response.json();
      if (data.invoices && data.invoices.length > 0) {
        setInvoices(data.invoices);
        // If it's just one invoice, redirect immediately
        if (data.invoices.length === 1) {
          window.location.href = data.invoices[0].checkoutLink;
        }
      } else {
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
          <a
            key={idx}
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
        ))}

        <p className="text-[10px] text-zinc-400 text-center italic">
          Your account will be upgraded automatically once both payments are settled.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 pt-6 border-t border-zinc-200">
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
        Pay with Bitcoin
      </button>
      
      {error && (
        <p className="mt-3 text-xs text-red-600 text-center font-medium">{error}</p>
      )}
      
      <p className="mt-4 text-[10px] text-zinc-400 text-center uppercase tracking-widest font-bold">
        Powered by BTCPay Server
      </p>
    </div>
  );
}
