import { useState, useRef, useEffect } from 'react';
import { auth, db } from '../../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Cpu, Send, Sparkles, Loader2, Terminal, Shield, Zap, Database, Code, Play } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { motion, AnimatePresence } from 'framer-motion';

export default function AIEngine() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string, timestamp: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [engineStatus, setEngineStatus] = useState<'idle' | 'processing' | 'optimizing'>('idle');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { 
      role: 'user', 
      content: userMsg, 
      timestamp: new Date().toLocaleTimeString() 
    }]);
    setIsLoading(true);
    setEngineStatus('processing');

    try {
      const response = await generateText(userMsg, "You are Rizzos AI Engine, a high-performance AI processing unit designed for complex tasks, data analysis, and technical problem-solving.");
      
      // Simulate "optimization" phase for the "Engine" feel
      setEngineStatus('optimizing');
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: response || 'No response from engine.', 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } catch (err: any) {
      console.error('Engine Error:', err);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: `CRITICAL ERROR: ${err.message || 'Engine failed to process request.'}`, 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } finally {
      setIsLoading(false);
      setEngineStatus('idle');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Engine Status', value: engineStatus.toUpperCase(), icon: Cpu, color: 'text-emerald-500' },
          { label: 'Neural Load', value: isLoading ? '84%' : '2%', icon: Zap, color: 'text-amber-500' },
          { label: 'Data Throughput', value: '1.2 GB/s', icon: Database, color: 'text-blue-500' },
          { label: 'Security Layer', value: 'ACTIVE', icon: Shield, color: 'text-red-500' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className={`p-2 rounded-xl bg-zinc-50 ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{stat.label}</p>
              <p className="text-sm font-bold text-zinc-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Engine Interface */}
      <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl overflow-hidden flex flex-col h-[600px]">
        {/* Terminal Header */}
        <div className="bg-zinc-800/50 px-6 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
              <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/50" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/50" />
            </div>
            <div className="h-4 w-px bg-zinc-700 mx-2" />
            <div className="flex items-center gap-2 text-zinc-400 font-mono text-xs">
              <Terminal className="w-3 h-3" />
              <span>rizzosaiv1.0.0 --engine rizzos-ai-engine</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isLoading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                {isLoading ? 'Processing...' : 'System Ready'}
              </span>
            </div>
          </div>
        </div>

        {/* Output Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 font-mono text-sm">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-4">
              <Cpu className="w-12 h-12 opacity-20" />
              <div className="text-center space-y-1">
                <p className="text-zinc-400">Rizzos AI Engine v1.0.0</p>
                <p className="text-[10px] uppercase tracking-widest">Waiting for command input...</p>
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                <span className={msg.role === 'user' ? 'text-blue-400' : 'text-red-400'}>
                  [{msg.timestamp}] {msg.role.toUpperCase()}
                </span>
              </div>
              <div className={`pl-4 border-l-2 ${msg.role === 'user' ? 'border-blue-500/30 text-zinc-300' : 'border-red-500/30 text-zinc-100'}`}>
                <div className="whitespace-pre-wrap leading-relaxed">
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-3 text-amber-500 text-xs animate-pulse">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{engineStatus === 'processing' ? 'EXECUTING NEURAL PATHWAYS...' : 'OPTIMIZING OUTPUT TENSORS...'}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-zinc-800/30 border-t border-zinc-800">
          <form onSubmit={handleSubmit} className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-mono">
              {'>'}
            </div>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter command or prompt for the engine..."
              className="w-full bg-zinc-900/50 border border-zinc-700 rounded-xl pl-10 pr-12 py-4 text-zinc-100 font-mono text-sm focus:outline-none focus:border-red-500/50 transition-all"
              disabled={isLoading}
            />
            <button 
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all disabled:bg-zinc-800 disabled:text-zinc-600"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
            </button>
          </form>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {[
              "Analyze data structure",
              "Generate technical spec",
              "Optimize code snippet",
              "Run security audit"
            ].map((cmd) => (
              <button
                key={cmd}
                onClick={() => setInput(cmd)}
                className="whitespace-nowrap px-3 py-1 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400 hover:text-white hover:bg-zinc-700 transition-all border border-zinc-700"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
