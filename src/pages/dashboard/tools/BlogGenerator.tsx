import { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { generateBlog, generateText } from '../../../services/aiService';
import { auth, db } from '../../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Sparkles, Save, Loader2, Wand2, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import SaveToProjectModal from '../../../components/SaveToProjectModal';
import { trackInteraction } from '../../../services/interactionTracker';

import { checkQuota, incrementUsage } from '../../../services/usageService';

export default function BlogGenerator() {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [improving, setImproving] = useState(false);
  const [fetchingTrends, setFetchingTrends] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quotaError, setQuotaError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [username, setUsername] = useState<string>('');
  const [referrer, setReferrer] = useState<string>('');

  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser?.uid) {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUsername(data.username || '');
          setReferrer(data.referrer || '');
        }
      }
    };
    fetchUserData();
  }, []);

  const handleGenerate = async () => {
    if (!topic) return;
    setQuotaError('');
    
    const quota = await checkQuota('blogs');
    if (!quota.allowed) {
      setQuotaError(`You've reached your monthly limit for blog generation. Upgrade your plan for more.`);
      return;
    }

    setLoading(true);
    await trackInteraction('generate_blog', { topic });
    try {
      const activeRef = username;
      const affiliateLink = activeRef ? `https://rizzosai.com/?ref=${activeRef}` : 'https://rizzosai.com';
      const blog = await generateBlog(topic, affiliateLink, history);
      setResult(blog || '');
      setHistory(prev => [...prev, 
        { role: 'user', parts: [{ text: topic }] },
        { role: 'assistant', parts: [{ text: blog }] }
      ]);
      await incrementUsage('blogs');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = async () => {
    if (!topic) return;
    setImproving(true);
    await trackInteraction('improve_topic', { topic });
    try {
      const improvedTopic = await generateText(`Improve this blog topic to be more engaging and SEO-friendly: "${topic}"`);
      if (improvedTopic) {
        setTopic(improvedTopic.trim());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setImproving(false);
    }
  };

  const fetchTrends = async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY is missing');
      return;
    }
    const ai = new GoogleGenAI({ apiKey });
    setFetchingTrends(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "What are the top 3 trending blog topics for a Bitcoin affiliate program right now? Provide a title for each.",
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING }
              }
            }
          }
        },
      });
      
      const trends = JSON.parse(response.text);
      if (trends.length > 0) {
        setTopic(trends[0].title);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingTrends(false);
    }
  };

  const handleSave = async () => {
    if (!result || !auth.currentUser) return;
    await trackInteraction('save_blog', { topic });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4">
        <label htmlFor="blog-topic" className="sr-only">Blog Topic</label>
        <div className="flex-1 flex gap-2">
          <input
            id="blog-topic"
            name="topic"
            type="text"
            autoComplete="off"
            placeholder="Enter a topic (e.g., Best AI Tools for Marketers 2026)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
          />
          <button
            onClick={fetchTrends}
            disabled={fetchingTrends}
            className="px-6 py-4 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-bold text-sm whitespace-nowrap"
          >
            {fetchingTrends ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
            {fetchingTrends ? 'Fetching...' : 'Get Trends'}
          </button>
          <button
            onClick={handleImprove}
            disabled={improving || !topic}
            className="px-6 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-bold text-sm whitespace-nowrap"
          >
            {improving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
            {improving ? 'Improving...' : 'Improve'}
          </button>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          Generate Article
        </button>
        <button
          onClick={() => setHistory([])}
          disabled={history.length === 0 || loading}
          className="px-4 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all text-sm font-medium disabled:opacity-50"
        >
          Clear History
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

      <SaveToProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        contentData={{
          type: 'Blog',
          title: topic || 'Generated Blog',
          content: result
        }}
      />
    </div>
  );
}
