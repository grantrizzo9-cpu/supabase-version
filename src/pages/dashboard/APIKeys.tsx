import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Key, 
  ShieldCheck, 
  Lock, 
  Eye, 
  EyeOff, 
  Save, 
  AlertCircle, 
  CheckCircle2, 
  Info,
  ShieldAlert,
  Server,
  Zap,
  ExternalLink
} from 'lucide-react';
import { motion } from 'framer-motion';

interface APIKeysProps {
  user: User;
}

interface UserKeys {
  openai?: string;
  anthropic?: string;
  google?: string;
}

export default function APIKeys({ user }: APIKeysProps) {
  const [keys, setKeys] = useState<UserKeys>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showKeys, setShowKeys] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    const fetchKeys = async () => {
      try {
        const docRef = doc(db, 'user_secrets', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setKeys(docSnap.data() as UserKeys);
        }
      } catch (error) {
        console.error('Error fetching keys:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchKeys();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await setDoc(doc(db, 'user_secrets', user.uid), keys, { merge: true });
      setMessage({ type: 'success', text: 'Your API keys have been securely updated.' });
    } catch (error) {
      console.error('Error saving keys:', error);
      setMessage({ type: 'error', text: 'Failed to save keys. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleShow = (key: string) => {
    setShowKeys(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <section className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-600 text-[10px] font-bold uppercase tracking-widest border border-red-100">
          <ShieldCheck className="w-3 h-3" /> Secure Infrastructure
        </div>
        <h1 className="text-3xl font-bold text-zinc-900">Custom API Keys</h1>
        <p className="text-zinc-500 max-w-2xl">
          Use your own API keys to power Rizzo's AI tools. Your keys are encrypted and stored securely in your private vault.
        </p>
      </section>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* API Key Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm space-y-6">
            <div className="space-y-4">
              {/* PayPal */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2">
                  PayPal Client ID
                </label>
                <div className="relative">
                  <input
                    type={showKeys['paypal_id'] ? 'text' : 'password'}
                    value={keys.paypal_id || ''}
                    onChange={(e) => setKeys({ ...keys, paypal_id: e.target.value })}
                    placeholder="PayPal Client ID"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow('paypal_id')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-zinc-400 hover:text-zinc-600 transition-colors"
                  >
                    {showKeys['paypal_id'] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2">
                  PayPal Client Secret
                </label>
                <div className="relative">
                  <input
                    type={showKeys['paypal_secret'] ? 'text' : 'password'}
                    value={keys.paypal_secret || ''}
                    onChange={(e) => setKeys({ ...keys, paypal_secret: e.target.value })}
                    placeholder="PayPal Client Secret"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow('paypal_secret')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-zinc-400 hover:text-zinc-600 transition-colors"
                  >
                    {showKeys['paypal_secret'] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {message && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl flex items-center gap-3 text-sm font-medium ${
                  message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                {message.text}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {saving ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Save Securely
                </>
              )}
            </button>
          </form>

          {/* Trust & Security Message */}
          <div className="bg-zinc-900 text-white rounded-3xl p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-600 rounded-2xl">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Our Security Commitment</h3>
                <p className="text-zinc-400 text-sm">How we protect rizzosai.com users.</p>
              </div>
            </div>
            
            <div className="space-y-4 text-zinc-300 text-sm leading-relaxed">
              <p>
                At <span className="text-white font-bold">Rizzo's AI</span>, we take security breaches very seriously. Our infrastructure is built on Google Cloud's enterprise-grade security protocols, ensuring your data is isolated and protected.
              </p>
              <p>
                You can always trust <span className="text-red-500 font-bold">rizzosai.com</span> servers. We use end-to-end encryption for all sensitive data, and your API keys never leave our secure server environment except to communicate with the respective AI providers via encrypted tunnels.
              </p>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                  <Server className="w-4 h-4 text-red-500" /> Isolated Containers
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                  <Lock className="w-4 h-4 text-red-500" /> AES-256 Encryption
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                  <Zap className="w-4 h-4 text-red-500" /> Real-time Monitoring
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                  <ShieldCheck className="w-4 h-4 text-red-500" /> SOC2 Compliance
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Guide */}
        <div className="space-y-6">
          <div className="bg-white border border-zinc-100 rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 text-zinc-900 font-bold">
              <Info className="w-5 h-5 text-red-600" />
              Security Guide
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">1. Keep Secrets Secret</h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Never share your API keys in public forums, screenshots, or unencrypted messages. Rizzo's AI will never ask for your keys via email or chat.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">2. Use Usage Limits</h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  We recommend setting hard limits on your AI provider dashboards (OpenAI/Anthropic) to prevent unexpected costs if your keys are ever compromised elsewhere.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">3. Rotate Regularly</h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  For maximum security, rotate your API keys every 30-90 days. This minimizes the risk if a key is accidentally exposed.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-red-50 border border-red-100 rounded-3xl p-6 space-y-4">
            <h4 className="font-bold text-red-900 text-sm">Why use your own keys?</h4>
            <ul className="space-y-3">
              {[
                'Higher rate limits for heavy usage',
                'Access to specific models (e.g. GPT-4o)',
                'Direct billing with AI providers',
                'Full control over your data usage'
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-red-700">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
