import { ShieldCheck, Lock, Wallet, AlertTriangle } from 'lucide-react';

export default function SecurityGuide() {
  return (
    <div className="p-8 space-y-10 max-w-4xl mx-auto">
      <div className="bg-zinc-900 text-white p-8 rounded-3xl space-y-4">
        <h2 className="text-3xl font-bold flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-red-500" />
          Bitcoin Security & Self-Custody
        </h2>
        <p className="text-zinc-300">
          Owning Bitcoin is like being your own bank. This guide teaches you how to keep your Bitcoin safe forever.
        </p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm space-y-6">
        <h3 className="text-2xl font-bold">1. The "Exchange Trap"</h3>
        <p className="text-zinc-600">
          Never leave large amounts of Bitcoin on an exchange (like Binance or CoinJar). Only keep what you plan to trade immediately. Move long-term savings to a wallet YOU control.
        </p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm space-y-6">
        <h3 className="text-2xl font-bold">2. Hardware vs. Software Wallets</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
            <h4 className="font-bold text-lg mb-2 flex items-center gap-2"><Wallet className="w-5 h-5 text-blue-500" /> Hardware (Trezor/Ledger)</h4>
            <p className="text-sm text-zinc-600">The gold standard. Keeps keys offline. If you never lose it, it's like your own personal ATM.</p>
          </div>
          <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
            <h4 className="font-bold text-lg mb-2 flex items-center gap-2"><Lock className="w-5 h-5 text-orange-500" /> Software (Electrum)</h4>
            <p className="text-sm text-zinc-600">Good temporary measure. Download only from electrum.org. Keep your seed phrase extremely private.</p>
          </div>
        </div>
      </div>

      <div className="bg-red-50 p-8 rounded-3xl border border-red-100 shadow-sm space-y-4">
        <h3 className="text-2xl font-bold text-red-900 flex items-center gap-2"><AlertTriangle className="w-6 h-6" /> Critical Advice</h3>
        <p className="text-red-800">
          If you ever lose access to your keys, you are better off transferring the coins to another wallet immediately. Think of this as a temporary measure until you have enough to get a Trezor or Ledger wallet, where your coins will always be safe. If you don't ever lose your Trezor or Ledger wallet, you will be holding on to this like it's your own ATM machine.
        </p>
      </div>
    </div>
  );
}
