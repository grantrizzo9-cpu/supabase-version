import { useState } from 'react';
import { generateBlog } from '../../../services/gemini';
import { db, auth } from '../../../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Sparkles, Save, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

import { checkQuota, incrementUsage } from '../../../services/usageService';

// ... existing imports ...

export default function BlogGenerator() {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quotaError, setQuotaError] = useState('');

  const handleGenerate = async () => {
    if (!topic) return;
    setQuotaError('');
    
    const quota = await checkQuota('blogs');
    if (!quota.allowed) {
      setQuotaError(`You've reached your monthly limit for blog generation. Upgrade your plan for more.`);
      return;
    }

    setLoading(true);
    try {
      const blog = await generateBlog(topic);
      setResult(blog || '');
      await incrementUsage('blogs');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result || !auth.currentUser) return;
    setSaving(true);
    try {
      // For simplicity, we'll save to a default project or create one
      // In a real app, we'd prompt for a project selection
      const projectRef = collection(db, 'contentProjects');
      // This is a bit simplified based on the blueprint
      // We'd normally find or create a project first
      alert('Saving functionality would go here, connecting to your projects.');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4">
        <input
          type="text"
          placeholder="Enter a topic (e.g., Best AI Tools for Marketers 2026)"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
        />
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          Generate Article
        </button>
      </div>

      {quotaError && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-600 text-sm rounded-xl">
          {quotaError}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-zinc-900">Generated Content</h3>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save to Projects'}
            </button>
          </div>
          <div className="prose max-w-none bg-zinc-50 border border-zinc-100 rounded-2xl p-8 overflow-y-auto max-h-[600px] text-zinc-900">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
