import { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { generateAdCopy, generateText } from '../../../services/aiService';
import { Sparkles, Loader2, Copy, Check, Save, Wand2, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import SaveToProjectModal from '../../../components/SaveToProjectModal';
import { trackInteraction } from '../../../services/interactionTracker';
import { checkQuota, incrementUsage } from '../../../services/usageService';

export default function AdGenerator() {
  const [details, setDetails] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [improving, setImproving] = useState(false);
  const [fetchingTrends, setFetchingTrends] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quotaError, setQuotaError] = useState('');

  const handleGenerate = async () => {
    if (!details) return;
    setQuotaError('');
    
    const quota = await checkQuota('ads');
    if (!quota.allowed) {
      setQuotaError(`You've reached your monthly limit for ad copy generation. Upgrade your plan for more.`);
      return;
    }

    setLoading(true);
    await trackInteraction('generate_ad', { details });
    setResult('');
    try {
      const ads = await generateAdCopy(details, history);
      setResult(ads || '');
      setHistory(prev => [...prev, 
        { role: 'user', parts: [{ text: `Generate ad copy for: ${details}` }] },
        { role: 'assistant', parts: [{ text: ads }] }
      ]);
      await incrementUsage('ads');
    } catch (err: any) {
      console.error(err);
      setQuotaError(err.message || 'Failed to generate ad copy. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = async () => {
    if (!details) return;
    setImproving(true);
    await trackInteraction('improve_ad_details', { details });
    try {
      const improvedDetails = await generateText(`Improve this ad description to be more persuasive and engaging: "${details}"`);
      if (improvedDetails) {
        setDetails(improvedDetails.trim());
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
        contents: "What are the top 3 trending marketing angles for a Bitcoin affiliate program right now? Provide a brief description for each.",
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
        setDetails(trends[0].description);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingTrends(false);
    }
  };

  const handleCopy = async () => {
    await trackInteraction('copy_ad_result', { details });
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <label htmlFor="ad-details" className="sr-only">Ad Details</label>
        <div className="flex gap-2">
          <textarea
            id="ad-details"
            name="details"
            placeholder="Describe your product or service in detail..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={4}
            className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl px-6 py-4 focus:outline-none focus:border-red-500 transition-colors resize-none text-zinc-900"
          />
          <div className="flex flex-col gap-2">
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
              disabled={improving || !details}
              className="px-6 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-bold text-sm whitespace-nowrap"
            >
              {improving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              {improving ? 'Improving...' : 'Improve'}
            </button>
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          Generate Ad Copy
        </button>
        <button
          onClick={() => setHistory([])}
          disabled={history.length === 0 || loading}
          className="w-full py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all text-sm font-medium disabled:opacity-50"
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
            <h3 className="text-xl font-bold text-zinc-900">Ad Variations</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
              >
                <Save className="w-4 h-4" />
                Save to Projects
              </button>
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
              >
                {copied ? <Check className="w-4 h-4 text-red-600" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy All'}
              </button>
            </div>
          </div>
          <div className="prose max-w-none bg-zinc-50 border border-zinc-100 rounded-2xl p-8 text-zinc-900">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}

      <SaveToProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        contentData={{
          type: 'Ad',
          title: 'Ad Copy',
          content: result
        }}
      />
    </div>
  );
}
