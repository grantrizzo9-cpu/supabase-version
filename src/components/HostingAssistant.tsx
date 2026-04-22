import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { MessageSquare, X, Send, Loader2, Bot, User, Minimize2, Maximize2, ShieldCheck, Server, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  image?: {
    data: string;
    mimeType: string;
  };
}

interface HostingAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HostingAssistant({ isOpen, onClose }: HostingAssistantProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: '1', 
      role: 'model', 
      content: 'Hello! I am your Rizzo\'s AI Hosting Assistant. I specialize in DNS, Google Cloud hosting, and secure deployments. How can I help you today?' 
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const data = base64.split(',')[1];
      setSelectedImage({ data, mimeType: file.type });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const userMessage = input.trim();
    const currentImage = selectedImage;

    setInput('');
    setSelectedImage(null);

    setMessages(prev => [...prev, { 
      id: Date.now().toString(), 
      role: 'user', 
      content: userMessage,
      image: currentImage || undefined
    }]);
    setIsLoading(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY || '';
      const ai = new GoogleGenAI({ apiKey });
      
      const contents: any[] = [];
      if (currentImage) {
        contents.push({
          inlineData: {
            data: currentImage.data,
            mimeType: currentImage.mimeType
          }
        });
      }
      if (userMessage) {
        contents.push({ text: userMessage });
      } else if (currentImage) {
        contents.push({ text: "What is in this image?" });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: { parts: contents },
        config: {
          systemInstruction: `You are Rizzo's AI Hosting Assistant. 
          Your goal is to help users with:
          1. DNS configuration (A record, CNAME, TXT records). Note: We only require ONE A record (216.239.32.21 or 216.239.34.21), but recommend two for reliability.
          2. Connecting domains to Google Cloud Run.
          3. Troubleshooting "Site Not Found" or "SSL Error" issues.
          4. Explaining the benefits of Rizzo's AI Secure Hosting (Google Cloud infrastructure, Cloudflare CDN).
          
          Always be professional, technical yet accessible, and emphasize security. 
          If a user asks about something unrelated to hosting, gently guide them back to hosting topics or suggest using the main Rizzo's AI Assistant.`,
          maxOutputTokens: 2048,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      });
      
      const text = response.text;

      if (text) {
        setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', content: text }]);
      } else {
        throw new Error('No response from AI');
      }
    } catch (error) {
      console.error('Hosting Assistant Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Sorry, I encountered an error. Please try again later.';
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', content: `Error: ${errorMessage}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ 
              opacity: 1, 
              scale: 1, 
              y: 0,
              height: '600px'
            }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-100 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 bg-zinc-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/20">
                  <Server className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Hosting Assistant</h3>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600/20 text-red-500 text-[10px] font-bold uppercase tracking-widest border border-red-600/30">
                      <ShieldCheck className="w-3 h-3" /> Secure Expert
                    </span>
                  </div>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-xl transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-zinc-50/50">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-4 max-w-[90%]",
                    msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                    msg.role === 'user' ? "bg-zinc-200" : "bg-red-600"
                  )}>
                    {msg.role === 'user' ? <User className="w-5 h-5 text-zinc-600" /> : <Bot className="w-5 h-5 text-white" />}
                  </div>
                  <div className={cn(
                    "p-4 rounded-3xl text-sm leading-relaxed shadow-sm",
                    msg.role === 'user' 
                      ? "bg-zinc-900 text-white rounded-tr-none" 
                      : "bg-white border border-zinc-100 text-zinc-800 rounded-tl-none"
                  )}>
                    {msg.image && (
                      <div className="mb-3 rounded-2xl overflow-hidden border border-white/10">
                        <img 
                          src={`data:${msg.image.mimeType};base64,${msg.image.data}`} 
                          alt="Uploaded content" 
                          className="max-w-full h-auto"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    <div className="markdown-body prose prose-sm max-w-none">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-4 mr-auto max-w-[90%]">
                  <div className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center shrink-0 shadow-sm">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div className="p-4 rounded-3xl bg-white border border-zinc-100 text-zinc-800 rounded-tl-none flex items-center gap-3 shadow-sm">
                    <Loader2 className="w-5 h-5 animate-spin text-red-600" />
                    <span className="text-sm font-medium text-zinc-500 italic">Analyzing infrastructure...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-6 bg-white border-t border-zinc-100">
              {selectedImage && (
                <div className="mb-4 flex items-center gap-3 p-3 bg-zinc-50 rounded-2xl border border-zinc-100">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-zinc-200 shadow-sm">
                    <img 
                      src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} 
                      alt="Preview" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <button 
                      onClick={() => setSelectedImage(null)}
                      className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-black/70 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-900">Screenshot Attached</p>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-0.5">Ready for analysis</p>
                  </div>
                </div>
              )}
              <div className="relative flex items-center gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask about DNS, hosting, or security..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-4 pl-6 pr-16 text-sm focus:outline-none focus:border-red-500 transition-colors shadow-inner"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <input 
                      type="file"
                      id="hosting-image-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                    <button
                      onClick={() => document.getElementById('hosting-image-upload')?.click()}
                      className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                      title="Upload screenshot"
                    >
                      <ImageIcon className="w-6 h-6" />
                    </button>
                  </div>
                </div>
                <button
                  onClick={handleSend}
                  disabled={(!input.trim() && !selectedImage) || isLoading}
                  className="p-4 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-600/20"
                >
                  <Send className="w-6 h-6" />
                </button>
              </div>
              <div className="flex items-center justify-center gap-4 mt-4">
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                  Secure Hosting Assistant v1.0
                </p>
                <div className="h-1 w-1 bg-zinc-300 rounded-full" />
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                  Powered by Gemini 3.1 Pro
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
