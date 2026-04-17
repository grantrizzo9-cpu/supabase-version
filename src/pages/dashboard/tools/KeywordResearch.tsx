import { useState, useRef } from 'react';
import { keywordResearch, generateText } from '../../../services/aiService';
import { Loader2, Search, TrendingUp, Save, Wand2, Upload } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Papa from 'papaparse';
import SaveToProjectModal from '../../../components/SaveToProjectModal';
import { trackInteraction } from '../../../services/interactionTracker';
import { checkQuota, incrementUsage } from '../../../services/usageService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function KeywordResearch() {
  const [topic, setTopic] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [improving, setImproving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quotaError, setQuotaError] = useState('');
  const [improveError, setImproveError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const suggestions = [
    "Bitcoin affiliate programs for high ticket",
    "Monetize crypto community telegram",
    "Best bitcoin referral for traders",
    "Passive income with crypto tools"
  ];

  const handleSearch = async () => {
    if (!topic) return;
    setQuotaError('');
    
    const quota = await checkQuota('keywords');
    if (!quota.allowed) {
      setQuotaError(`You've reached your monthly limit for keyword research. Upgrade your plan for more.`);
      return;
    }

    setLoading(true);
    await trackInteraction('analyze_keywords', { topic });
    try {
      const data = await keywordResearch(topic, history);
      setResults(data);
      setHistory(prev => [...prev, 
        { role: 'user', parts: [{ text: `Perform keyword research for the topic: ${topic}` }] },
        { role: 'assistant', parts: [{ text: JSON.stringify(data) }] }
      ]);
      await incrementUsage('keywords');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = async () => {
    if (!topic) return;
    setImproving(true);
    setImproveError('');
    await trackInteraction('improve_keyword_topic', { topic });
    try {
      const prompt = `Based on the topic: "${topic}", provide a creative, expanded list of 4 highly unique, unsaturated long-tail keywords that focus on 'buying intent'.
Avoid generic or saturated terms. Explore semantic intersections (e.g., combining affiliate programs + specialized web app creation tools).
Focus on hidden opportunities and specific problems that new Bitcoin or crypto users face.
Return a JSON array of 4 objects with keys: keyword, searchIntent, competition (Low/Medium/High), and searchVolume (estimated - Average Monthly search volume).`;
      
      const response = await generateText(prompt, "You are an SEO powerhouse. Return ONLY a valid JSON array.");
      
      if (!response) {
        throw new Error("No response from AI");
      }

      // Strip any potential markdown formatting
      const cleanedResponse = response.replace(/^```json\s*/, '').replace(/```\s*$/, '').trim();
      const data = JSON.parse(cleanedResponse);
      
      if (Array.isArray(data)) {
        setResults(data);
        setTopic(topic + ' (Expanded)');
      } else {
        throw new Error("Invalid format returned by AI");
      }
    } catch (err) {
      console.error(err);
      setImproveError('Failed to improve the topic. Please try again.');
    } finally {
      setImproving(false);
    }
  };

  const handleSave = async () => {
    await trackInteraction('save_keywords', { topic });
    setIsModalOpen(true);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          // Map CSV headers to expected tool format (e.g., Keyword, Intent, Competition, Volume)
          const formattedData = results.data.map((row: any) => ({
            keyword: row.Keyword || row.keyword || '',
            searchIntent: row.Intent || row.intent || 'Unknown',
            competition: row.Competition || row.competition || 'Medium',
            searchVolume: row.Volume || row.volume || 'N/A'
          }));
          setResults(formattedData);
          setTopic('Imported Keywords');
        }
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 flex flex-col gap-2">
          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                id="keyword-topic"
                name="topic"
                type="text"
                autoComplete="off"
                placeholder="Enter a niche or topic..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
              />
            </div>
            <button
              onClick={handleImprove}
              disabled={improving || !topic}
              className="px-6 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-bold text-sm whitespace-nowrap"
            >
              {improving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              {improving ? 'Improving...' : 'Improve'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(s => (
              <button 
                key={s} 
                onClick={() => setTopic(s)} 
                className="text-xs bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full hover:bg-zinc-200 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={handleSearch}
          disabled={loading}
          className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
          Analyze Keywords
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all text-sm font-medium flex items-center gap-2"
        >
          <Upload className="w-4 h-4" />
          Import CSV
        </button>
        <input 
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".csv"
          className="hidden"
        />
        <button
          onClick={() => { setHistory([]); setResults([]); }}
          disabled={(history.length === 0 && results.length === 0) || loading}
          className="px-4 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all text-sm font-medium disabled:opacity-50"
        >
          Clear History
        </button>
      </div>

      {(quotaError || improveError) && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-600 text-sm rounded-xl">
          {quotaError || improveError}
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-zinc-900">Keyword Results</h3>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
            >
              <Save className="w-4 h-4" />
              Save to Projects
            </button>
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="py-4 px-4 text-sm font-bold text-zinc-400 uppercase tracking-wider">Keyword</th>
                <th className="py-4 px-4 text-sm font-bold text-zinc-400 uppercase tracking-wider">Intent</th>
                <th className="py-4 px-4 text-sm font-bold text-zinc-400 uppercase tracking-wider">Competition</th>
                <th className="py-4 px-4 text-sm font-bold text-zinc-400 uppercase tracking-wider">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {results.map((item, i) => (
                <tr key={i} className="hover:bg-zinc-50 transition-colors">
                  <td className="py-4 px-4 font-medium text-zinc-900">{item.keyword}</td>
                  <td className="py-4 px-4">
                    <span className="px-2 py-1 rounded-md bg-zinc-50 text-xs text-zinc-500 border border-zinc-100">
                      {item.searchIntent}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className={cn(
                      "px-2 py-1 rounded-md text-xs font-bold border",
                      item.competition === 'Low' ? "bg-red-500/10 text-red-600 border-red-500/20" :
                      item.competition === 'Medium' ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" :
                      "bg-blue-500/10 text-blue-600 border-blue-500/20"
                    )}>
                      {item.competition}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-zinc-500">{item.searchVolume}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}

      <SaveToProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        contentData={{
          type: 'Keyword',
          title: topic || 'Keyword Research',
          content: JSON.stringify(results, null, 2)
        }}
      />
    </div>
  );
}
