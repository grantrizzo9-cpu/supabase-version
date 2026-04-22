import { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { generateVideoScript, generateText } from '../../../services/aiService';
import { Sparkles, Loader2, Video, FileText, Play, Save, Lock, Wand2, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import SaveToProjectModal from '../../../components/SaveToProjectModal';
import { auth, db } from '../../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { trackInteraction } from '../../../services/interactionTracker';
import { checkQuota, incrementUsage } from '../../../services/usageService';

export default function VideoGenerator() {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [improving, setImproving] = useState(false);
  const [fetchingTrends, setFetchingTrends] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState('');

  // const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! }); // Moved inside fetchTrends

  useEffect(() => {
    const fetchPlan = async () => {
      if (!auth.currentUser?.uid) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setPlan(userDoc.data()?.plan || 'Free');
    };
    fetchPlan();
  }, []);

  const handleGenerate = async () => {
    if (!topic) return;
    setQuotaError('');

    const quota = await checkQuota('videos');
    if (!quota.allowed) {
      setQuotaError(`You've reached your monthly limit for video generation. Upgrade your plan for more.`);
      return;
    }

    setLoading(true);
    await trackInteraction('generate_video_script', { topic });
    try {
      const script = await generateVideoScript(topic, history);
      setResult(script || '');
      setHistory(prev => [...prev, 
        { role: 'user', parts: [{ text: `Generate a detailed, engaging video script for a short video explaining: ${topic}` }] },
        { role: 'assistant', parts: [{ text: script }] }
      ]);
      await incrementUsage('videos');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = async () => {
    if (!topic) return;
    setImproving(true);
    await trackInteraction('improve_video_topic', { topic });
    try {
      const improvedTopic = await generateText(`Improve this video script topic to be more engaging and viral: "${topic}"`);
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
        contents: "What are the top 3 trending video topics for a Bitcoin affiliate program right now? Provide a brief description for each.",
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                description: { type: Type.STRING }
              }
            }
          }
        },
      });
      
      const trends = JSON.parse(response.text);
      if (trends.length > 0) {
        setTopic(trends[0].description);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingTrends(false);
    }
  };

  const handleSave = async () => {
    await trackInteraction('save_video_script', { topic });
    setIsModalOpen(true);
  };

  if (plan?.startsWith('Starter') || plan === 'Free') {
    return (
      <div className="p-12 rounded-3xl bg-zinc-50 border border-zinc-100 text-center">
        <div className="w-20 h-20 bg-red-500/10 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <Lock className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-bold mb-4">Video Generator Locked</h2>
        <p className="text-zinc-500 mb-8 max-w-md mx-auto">
          Video Generator and AI Video Generation are available on our Pro and Diamond plans. Upgrade to unlock these powerful features.
        </p>
        <Link to="/pricing" className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all">
          Upgrade to Pro
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative flex gap-2">
          <div className="relative flex-1">
            <Video className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              id="video-topic"
              name="topic"
              type="text"
              autoComplete="off"
              placeholder="What is your video about?"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
            />
          </div>
          <button
            onClick={fetchTrends}
            disabled={fetchingTrends}
            className="px-4 py-4 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            title="Fetch Trends"
          >
            {fetchingTrends ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
          </button>
          <button
            onClick={handleImprove}
            disabled={improving || !topic}
            className="px-4 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            title="Improve topic"
          >
            {improving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
          </button>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
          Generate Script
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
            <h3 className="text-xl font-bold flex items-center gap-2 text-zinc-900">
              <FileText className="w-5 h-5 text-red-600" />
              Video Script
            </h3>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
            >
              <Save className="w-4 h-4" />
              Save to Projects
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
          type: 'VideoScript',
          title: topic || 'Video Script',
          content: result
        }}
      />
    </div>
  );
}
