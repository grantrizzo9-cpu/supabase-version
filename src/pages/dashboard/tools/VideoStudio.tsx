import { useState } from 'react';
import { generateVideoScript } from '../../../services/gemini';
import { Sparkles, Loader2, Video, FileText, Play, Save } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import SaveToProjectModal from '../../../components/SaveToProjectModal';

export default function VideoStudio() {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleGenerate = async () => {
    if (!topic) return;
    setLoading(true);
    try {
      const script = await generateVideoScript(topic);
      setResult(script || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Video className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
          <input
            type="text"
            placeholder="What is your video about?"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors text-zinc-900"
          />
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
          Generate Script
        </button>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold flex items-center gap-2 text-zinc-900">
              <FileText className="w-5 h-5 text-red-600" />
              Video Script
            </h3>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
            >
              <Save className="w-4 h-4" />
              Save to Projects
            </button>
          </div>
          <div className="prose max-w-none bg-zinc-50 border border-zinc-100 rounded-2xl p-8 overflow-y-auto max-h-[600px] text-zinc-900">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
          
          <div className="p-6 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-600 text-sm">
            <p className="font-bold mb-1">Coming Soon: Text-to-Video AI</p>
            <p className="opacity-80">We are currently integrating a text-to-video model to automatically generate video clips from your scripts.</p>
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
