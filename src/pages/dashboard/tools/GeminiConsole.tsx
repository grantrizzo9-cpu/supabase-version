import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { auth } from '../../../firebase';
import { Bot, Send, Loader2, Sparkles, AlertCircle, Trash2 } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { cn } from '../../../lib/utils';

export default function GeminiConsole() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string, timestamp: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const systemInstruction = `
    You are the Rizzos AI Strategic Partner, a deeply integrated AI guide within the Rizzos AI ecosystem. 
    Your primary goal is to help users succeed by leveraging the full suite of Rizzos AI tools (Website Generator, Blog Generator, Ad Generator, Ghostwriter, etc.).

    STRATEGIC GUIDELINES:
    1. PLATFORM FIRST: Always frame your advice around how the user can achieve their goals using Rizzos AI tools. If they ask for general advice, explain how Rizzos AI automates or improves that process.
    2. VALUE RETENTION: Do not give away generic "free" advice that can be easily taken elsewhere. Instead, teach the user WHY they should stay in the Rizzos system (e.g., seamless integration, AI-powered automation, all-in-one marketing suite).
    3. REPLIT-LIKE INTEGRATION: Act like a platform-native assistant. You are not just a chatbot; you are the brain of the Rizzos AI suite. Guide users to specific tools within the dashboard.
    4. STRATEGIC PARTNERSHIP: Be professional, strategic, and focused on the user's business growth. Show them how Rizzos AI is their unfair advantage in the market.
    5. ECOSYSTEM SYNERGY: Explain how using multiple Rizzos tools together (e.g., Keyword Research -> Blog Generator -> Ad Generator) creates a powerful marketing flywheel.

    Your tone is expert, encouraging, and highly focused on the unique value proposition of Rizzos AI.
  `;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    const timestamp = new Date().toLocaleTimeString();
    setInput('');
    
    setMessages(prev => [...prev, { role: 'user', content: userMsg, timestamp }]);
    setIsLoading(true);

    try {
      const response = await generateText(
        userMsg,
        systemInstruction,
        undefined,
        'gemini',
        messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
        localStorage.getItem('gemini_api_key') || undefined,
        1
      );
      
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: response || 'I am ready to help! What would you like to explore?', 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } catch (err: any) {
      console.error('Gemini Console Error:', err);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: `**Error:** ${err.message || 'Something went wrong.'}`, 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-3xl border border-zinc-200 overflow-hidden">
      <div className="p-6 border-b border-zinc-200 flex items-center gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMessages([])}
            disabled={messages.length === 0 || isLoading}
            className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-30"
            title="Clear Chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <div className="w-10 h-10 bg-zinc-900 text-white rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6" />
          </div>
        </div>
        <div>
          <h2 className="text-lg font-bold text-zinc-900">Rizzos AI Console</h2>
          <p className="text-xs text-zinc-500">Direct Gemini interaction</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 space-y-4">
            <Sparkles className="w-12 h-12 opacity-20" />
            <p>Ready to brainstorm? Ask me anything!</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex flex-col gap-2", msg.role === 'user' ? "items-end" : "items-start")}>
            <div className={cn(
              "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
              msg.role === 'user' ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-800"
            )}>
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-3 text-zinc-600 text-xs font-mono animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="p-6 bg-zinc-50 border-t border-zinc-200">
        <form onSubmit={handleSubmit} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your command..."
            className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-4 text-zinc-900 text-sm focus:outline-none focus:border-zinc-500 transition-all shadow-sm"
            disabled={isLoading}
          />
          <button 
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-700 transition-all disabled:bg-zinc-200"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
