import { useState } from 'react';
import { Coins, ExternalLink, Loader2 } from 'lucide-react';

interface BitcoinPaymentProps {
  amount: number;
  planName: string;
  userUid: string;
}

export default function BitcoinPayment({ amount, planName, userUid }: BitcoinPaymentProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          userId: userUid,
          planName,
          redirectUrl: `${window.location.origin}/dashboard?payment=success`
        }),
      });

      const data = await response.json();
      if (data.checkoutLink) {
        // Redirect to BTCPay checkout
        window.location.href = data.checkoutLink;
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
