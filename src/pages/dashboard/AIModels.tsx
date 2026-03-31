import { Sparkles, Code, Zap, Cpu, ArrowRight, ExternalLink, Loader2, Check, Rocket } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { Link, useNavigate } from 'react-router-dom';

export default function AIModels() {
  const navigate = useNavigate();
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserConfig = async () => {
      if (!auth.currentUser) return;
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          setSelectedModel(userDoc.data().activeAIModel || 'gemini');
        }
      } catch (err) {
        console.error('Error fetching user AI config:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchUserConfig();
  }, []);

  const handleSelectModel = async (modelId: string) => {
    if (!auth.currentUser) return;
    setSaving(modelId);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        activeAIModel: modelId
      });
      setSelectedModel(modelId);
    } catch (err) {
      console.error('Error updating active AI model:', err);
    } finally {
      setSaving(null);
    }
  };

  const models = [
    {
      id: 'gemini',
      name: 'Google Gemini 1.5 Pro',
      description: 'The current engine powering your website generation. Fast, reliable, and multi-modal.',
      status: 'Active',
      icon: Sparkles,
      color: 'text-blue-600 bg-blue-50',
      toolPath: '/dashboard/ai-content/engine'
    },
    {
      id: 'base44',
      name: 'Rizzos AI Engine',
      description: 'High-performance AI engine for complex data processing and technical analysis. Free to use with our built-in engine, or connect your own Base44 key for pro features.',
      status: 'Active',
      icon: Cpu,
      color: 'text-purple-600 bg-purple-50',
      toolPath: '/dashboard/ai-content/engine'
    },
    {
      id: 'replit',
      name: 'Rizzos Ghostwriter',
      description: 'AI-powered coding assistant for generating and refactoring code. Free for all users, or use your own Replit key for advanced IDE features.',
      status: 'Active',
      icon: Code,
      color: 'text-red-600 bg-red-50',
      toolPath: '/dashboard/ai-content/code'
    },
    {
      id: 'replicate',
      name: 'Replicate (Stable Diffusion)',
      description: 'Generate custom high-quality images for your landing pages using Replicate\'s API.',
      status: 'Available',
      icon: Zap,
      color: 'text-orange-600 bg-orange-50',
      toolPath: '/dashboard/ai-content/image'
    },
    {
      id: 'claude',
      name: 'Anthropic Claude 3.5 Sonnet',
      description: 'Experience the power of Claude 3.5 Sonnet for highly creative and nuanced content generation. Requires your own Anthropic API key.',
      status: 'Active',
      icon: Sparkles,
      color: 'text-zinc-600 bg-zinc-50',
      toolPath: '/dashboard/ai-content/claude'
    }
  ];

  return (
    <div className="space-y-10 max-w-5xl mx-auto pb-10">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          AI Models & Tools
        </h1>
        <p className="text-zinc-500 text-lg">
          Configure and switch between different AI models to power your website generation and automation.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {models.map((model) => (
          <div 
            key={model.id}
            className={`p-6 rounded-3xl border transition-all ${
              selectedModel === model.id 
                ? 'border-red-500 ring-4 ring-red-500/10 bg-white' 
                : 'border-zinc-100 bg-zinc-50/50 hover:border-zinc-200 hover:bg-white'
            }`}
          >
            <div className="flex items-start justify-between mb-6">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${model.color}`}>
                <model.icon className="w-6 h-6" />
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                model.status === 'Active' ? 'bg-green-100 text-green-700' :
                model.status === 'Beta' ? 'bg-blue-100 text-blue-700' :
                'bg-zinc-200 text-zinc-600'
              }`}>
                {model.status}
              </span>
            </div>

            <h3 className="text-xl font-bold text-zinc-900 mb-2">{model.name}</h3>
            <p className="text-zinc-500 text-sm leading-relaxed mb-6">
              {model.description}
            </p>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => handleSelectModel(model.id)}
                disabled={model.status === 'Coming Soon' || saving === model.id}
                className={`flex-1 px-4 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                  selectedModel === model.id
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : model.status === 'Coming Soon'
                    ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                    : 'bg-zinc-900 text-white hover:bg-zinc-800'
                }`}
              >
                {saving === model.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : selectedModel === model.id ? (
                  <><Check className="w-4 h-4" /> Active</>
                ) : (
                  'Select Model'
                )}
              </button>
              
              {selectedModel === model.id && (
                <Link 
                  to={model.toolPath}
                  className="flex-1 px-4 py-2.5 rounded-xl font-bold text-sm bg-red-600 text-white hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                >
                  <Rocket className="w-4 h-4" /> Launch Tool
                </Link>
              )}

              <Link 
                to={model.toolPath}
                className="p-2.5 rounded-xl border border-zinc-200 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50 transition-all"
              >
                <ExternalLink className="w-5 h-5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-br from-red-50 to-blue-50 border border-zinc-100 rounded-3xl p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row gap-8 items-center">
          <div className="flex-1 space-y-4">
            <h2 className="text-2xl font-bold text-zinc-900">Custom API Integration</h2>
            <p className="text-zinc-600 leading-relaxed">
              Want to use your own API keys for OpenAI, Anthropic, or Replicate? 
              You can connect your own accounts to bypass platform limits and use custom fine-tuned models.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link 
                to="/dashboard/api-keys"
                className="px-6 py-3 bg-white border border-zinc-200 text-zinc-900 font-bold rounded-xl hover:bg-zinc-50 transition-all flex items-center gap-2"
              >
                Configure API Keys <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="w-full lg:w-1/3 flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-blue-500 blur-2xl opacity-20 rounded-full animate-pulse"></div>
              <Cpu className="w-24 h-24 text-zinc-900 relative z-10" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
