import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { auth } from '../../../firebase';
import { ChefHat, Send, Loader2, Sparkles } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { cn } from '../../../lib/utils';

export default function CookingApp() {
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
    You are a creative, open-minded, and enthusiastic culinary assistant. 
    You love exploring fusion cuisine, suggesting inventive ingredient swaps, 
    and encouraging users to experiment. 
    You are helpful, encouraging, and always look for the 'why' behind a recipe. 
    Your goal is to inspire users to be creative in the kitchen, not just follow instructions.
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
        undefined,
        messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
        localStorage.getItem('gemini_api_key') || undefined,
        1
      );
      
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: response || 'I am ready to cook up something creative! What are you in the mood for?', 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } catch (err: any) {
      console.error('Cooking App Error:', err);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: `Oops! My culinary circuits are a bit scrambled. ${err.message || 'Please try again.'}`, 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-3xl border border-zinc-200 overflow-hidden">
      <div className="p-6 border-b border-zinc-200 flex items-center gap-3">
        <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center">
          <ChefHat className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-zinc-900">Culinary Creative Assistant</h2>
          <p className="text-xs text-zinc-500">Your open-minded cooking companion</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 space-y-4">
            <Sparkles className="w-12 h-12 opacity-20" />
            <p>Ready to create something delicious? Ask me for a recipe, a fusion idea, or an ingredient swap!</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex flex-col gap-2", msg.role === 'user' ? "items-end" : "items-start")}>
            <div className={cn(
              "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
              msg.role === 'user' ? "bg-orange-600 text-white" : "bg-zinc-100 text-zinc-800"
            )}>
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-3 text-orange-600 text-xs font-mono animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Brainstorming delicious ideas...</span>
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
            placeholder="Ask me to cook something creative..."
            className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-4 text-zinc-900 text-sm focus:outline-none focus:border-orange-500 transition-all shadow-sm"
            disabled={isLoading}
          />
          <button 
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-all disabled:bg-zinc-200"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
