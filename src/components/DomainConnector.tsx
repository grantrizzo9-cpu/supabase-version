import React, { useState } from 'react';
import { auth } from '../firebase';
import { Loader2, Globe, CheckCircle2, AlertCircle } from 'lucide-react';

export default function DomainConnector() {
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSetup = async () => {
    console.log('handleSetup called with domain:', domain);
    if (!domain) return;
    setLoading(true);
    setMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      console.log('Token:', token ? 'Got token' : 'No token');
      const response = await fetch('/api/dns/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ domain })
      });

      const data = await response.json().catch(() => ({ error: 'Invalid response from server' }));
      console.log('Response:', data);
      if (response.ok) {
        setMessage({ type: 'success', text: 'DNS records successfully uploaded to Cloudflare!' });
      } else {
        throw new Error(data.error || data.message || 'Failed to setup DNS');
      }
    } catch (err: any) {
      console.error('Setup error:', err);
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm space-y-6"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-3">
        <Globe className="w-6 h-6 text-red-600" />
        <h3 className="text-xl font-bold text-zinc-900">Connect Domain Automatically</h3>
      </div>
      <p className="text-zinc-500 text-sm">
        Enter your domain name below, and we will automatically configure the necessary DNS records in our Cloudflare account for you.
      </p>
      
      <div className="space-y-4">
        <input
          type="text"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="example.com"
          className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all text-sm"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSetup();
          }}
          disabled={loading || !domain}
          className="w-full py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Connect Domain'}
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-xl flex items-center gap-3 text-sm font-medium ${
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          {message.text}
        </div>
      )}
    </div>
  );
}
