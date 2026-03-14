import { useState } from 'react';
import { generateWebsiteContent } from '../../../services/gemini';
import { db, auth } from '../../../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Sparkles, Loader2, Globe, Layout, CheckCircle2 } from 'lucide-react';

export default function WebsiteBuilder() {
  const [niche, setNiche] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleBuild = async () => {
    if (!niche || !auth.currentUser) return;
    setLoading(true);
    setSuccess(false);
    try {
      const content = await generateWebsiteContent(niche);
      
      // Save to user's websites
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'websites'), {
        niche: niche,
        theme: 'Modern Dark',
        contentJson: content,
        status: 'Saved',
        createdAt: serverTimestamp()
      });

      setSuccess(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-10 py-10">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-red-500/10 rounded-3xl flex items-center justify-center mx-auto text-red-600">
          <Globe className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-bold text-zinc-900">1-Click Website Builder</h2>
        <p className="text-zinc-500">Enter your niche and let our AI generate a complete, high-converting affiliate website for you.</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Target Niche</label>
          <input
            type="text"
            placeholder="e.g., Sustainable Yoga Gear, AI Software Reviews"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
          />
        </div>

        <button
          onClick={handleBuild}
          disabled={loading}
          className="w-full py-5 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
          Build My Website
        </button>

        {success && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center gap-4 text-red-600"
          >
            <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
            <div>
              <p className="font-bold">Website Generated Successfully!</p>
              <p className="text-sm opacity-80">You can view and manage it in the "My Websites" section.</p>
            </div>
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-10 border-t border-zinc-100">
        <div className="flex items-start gap-3">
          <Layout className="w-5 h-5 text-zinc-400 mt-1" />
          <div className="text-sm">
            <p className="font-bold text-zinc-900">SEO Optimized</p>
            <p className="text-zinc-500">Pre-written content designed to rank.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Globe className="w-5 h-5 text-zinc-400 mt-1" />
          <div className="text-sm">
            <p className="font-bold text-zinc-900">Mobile Ready</p>
            <p className="text-zinc-500">Fully responsive layouts out of the box.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { motion } from 'motion/react';
