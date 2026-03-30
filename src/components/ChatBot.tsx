import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { MessageSquare, X, Send, Loader2, Bot, User, Minimize2, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth } from '../firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'model', content: 'Hello! I am your Rizzosai assistant. How can I help you today?' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(() => localStorage.getItem('isAdminMode') === 'true');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('isAdminMode', String(isAdminMode));
  }, [isAdminMode]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'user', content: userMessage }]);
    setIsLoading(true);

    // Trigger phrase check (more flexible)
    if (userMessage.toLowerCase().includes("go and get your rockets ready my lovely ai bot")) {
      console.log('DEBUG: Trigger phrase detected.');
      console.log('DEBUG: auth.currentUser:', auth.currentUser);
      console.log('DEBUG: auth.currentUser?.email:', auth.currentUser?.email);
      
      if (auth.currentUser?.email === 'rentapog@gmail.com') {
        setIsAdminMode(true);
        setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: 'Admin Mode Activated. What is your command?' }]);
      } else {
        setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: `You are not authorized to activate Admin Mode. Current user: ${auth.currentUser?.email || 'None'}` }]);
      }
      setIsLoading(false);
      return;
    }

    try {
      console.log('DEBUG: isAdminMode:', isAdminMode, 'userMessage:', userMessage, 'auth.currentUser:', auth.currentUser?.email);
      if (isAdminMode && userMessage.startsWith('/')) {
        // Execute Admin Command
        const commandParts = userMessage.slice(1).split(' ');
        console.log('Executing admin command:', commandParts[0]);
        
        let body;
        if (commandParts[0] === 'provision_custom_domain') {
          body = {
            command: commandParts[0],
            args: { custom_domain: commandParts[1], project_id: commandParts[2] },
            userEmail: auth.currentUser?.email
          };
        } else {
          body = {
            command: commandParts[0],
            args: { domain: commandParts[1], userId: commandParts[2] },
            userEmail: auth.currentUser?.email
          };
        }

        try {
          const response = await fetch('/api/admin/command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          const data = await response.json();
          if (!response.ok) {
            setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: `Error: ${data.error || 'Unknown error'}` }]);
          } else {
            setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: JSON.stringify(data) }]);
          }
        } catch (error) {
          console.error('Admin command error:', error);
          setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: 'Error executing admin command.' }]);
        } finally {
          setIsLoading(false);
        }
      } else {
        // Normal Chat (or conversational admin request)
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-pro-preview",
          contents: userMessage,
          config: {
            maxOutputTokens: 2048,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
          }
        });
        
        const text = response.text;

        if (text) {
          setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: text }]);
        } else {
          throw new Error('No response from AI');
        }
      } catch (error: any) {
        if (error?.message?.includes('API_KEY_INVALID') || error?.message?.includes('expired')) {
          setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: 'Your Gemini API key is invalid or expired. Please update it in the App Settings (Gear Icon > Secrets).' }]);
        } else {
          throw error;
        }
      }
      }
    } catch (error) {
      console.error('Chat Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Sorry, I encountered an error. Please try again later.';
      setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: `Chat Error: ${errorMessage}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ 
              opacity: 1, 
              scale: 1, 
              y: 0,
              height: isMinimized ? '64px' : '500px'
            }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={cn(
              "w-[350px] sm:w-[400px] bg-white rounded-3xl shadow-2xl border border-zinc-100 flex flex-col overflow-hidden mb-4 transition-all duration-300",
              isMinimized && "h-16"
            )}
          >
            {/* Header */}
            <div className="p-4 bg-zinc-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-red-600 rounded-xl flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Rizzosai Assistant</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Online</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50/50">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex gap-3 max-w-[85%]",
                        msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                      )}
                    >
                      <div className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                        msg.role === 'user' ? "bg-zinc-200" : "bg-red-600"
                      )}>
                        {msg.role === 'user' ? <User className="w-4 h-4 text-zinc-600" /> : <Bot className="w-4 h-4 text-white" />}
                      </div>
                      <div className={cn(
                        "p-3 rounded-2xl text-sm leading-relaxed",
                        msg.role === 'user' 
                          ? "bg-zinc-900 text-white rounded-tr-none" 
                          : "bg-white border border-zinc-100 text-zinc-800 shadow-sm rounded-tl-none"
                      )}>
                        <div className="markdown-body">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 mr-auto max-w-[85%]">
                      <div className="w-8 h-8 bg-red-600 rounded-xl flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="p-3 rounded-2xl bg-white border border-zinc-100 text-zinc-800 shadow-sm rounded-tl-none flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                        <span className="text-xs font-medium text-zinc-500">Thinking...</span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 bg-white border-t border-zinc-100">
                  <div className="relative">
                    <label htmlFor="chat-input" className="sr-only">Ask Rizzosai anything</label>
                    <input
                      id="chat-input"
                      name="chat-input"
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Ask Rizzosai anything..."
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-red-500 transition-colors"
                    />
                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[10px] text-center text-zinc-400 mt-3 font-medium">
                    Powered by Gemini 3.1 Pro
                  </p>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
        className={cn(
          "w-14 h-14 bg-zinc-900 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:bg-zinc-800 transition-all group relative",
          isOpen && "hidden"
        )}
      >
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 rounded-full border-2 border-white animate-pulse" />
        <MessageSquare className="w-6 h-6 group-hover:rotate-12 transition-transform" />
      </motion.button>
    </div>
  );
}
