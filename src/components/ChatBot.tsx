import { useState, useRef, useEffect } from 'react';
// import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { MessageSquare, X, Send, Loader2, Bot, User, Minimize2, Maximize2, Image as ImageIcon, Paperclip } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth } from '../firebase';
import { ADMIN_EMAILS } from '../constants';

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

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'model', content: 'Hello! I am your Rizzo\'s AI assistant. How can I help you today?' }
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
      id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), 
      role: 'user', 
      content: userMessage,
      image: currentImage || undefined
    }]);
    setIsLoading(true);

    // Trigger phrase check (more flexible)
    if (userMessage.toLowerCase().includes("go and get your rockets ready my lovely ai bot")) {
      console.log('DEBUG: Trigger phrase detected.');
      console.log('DEBUG: auth.currentUser:', auth.currentUser);
      console.log('DEBUG: auth.currentUser?.email:', auth.currentUser?.email);
      
      if (auth.currentUser?.email && ADMIN_EMAILS.includes(auth.currentUser.email)) {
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
        // Use Hugging Face Inference API for text
        if (userMessage && !currentImage) {
          const HF_MODEL = "HuggingFaceH4/zephyr-7b-beta"; // You can change to any available text model
          const HF_API_URL = `https://api-inference.huggingface.co/models/${HF_MODEL}`;
          const payload = {
            inputs: userMessage,
            options: { wait_for_model: true }
          };
          const hfResponse = await fetch(HF_API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
              // Optionally add Authorization: `Bearer YOUR_HF_TOKEN` if you have one
            },
            body: JSON.stringify(payload)
          });
<<<<<<< HEAD
        }
        if (userMessage) {
          contents.push({ text: userMessage });
        } else if (currentImage) {
          contents.push({ text: "What is in this image?" });
        }

        const response = await ai.models.generateContent({
          model: "gemini-flash-latest",
          contents: { parts: contents },
          config: {
            maxOutputTokens: 2048,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
=======
          const data = await hfResponse.json();
          let text = "";
          if (Array.isArray(data) && data[0]?.generated_text) {
            text = data[0].generated_text;
          } else if (data.generated_text) {
            text = data.generated_text;
          } else if (data.error) {
            text = `Hugging Face API error: ${data.error}`;
          } else {
            text = "No response from Hugging Face API.";
>>>>>>> ba4070a (WIP: save local changes before pull)
          }
          setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: text }]);
        } else {
          setMessages(prev => [...prev, { id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9), role: 'model', content: "Image and multimodal support is not available with Hugging Face free API in this demo." }]);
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
                  <h3 className="text-sm font-bold">Rizzo's AI Assistant</h3>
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
                        {msg.image && (
                          <div className="mb-2 rounded-lg overflow-hidden border border-white/10">
                            <img 
                              src={`data:${msg.image.mimeType};base64,${msg.image.data}`} 
                              alt="Uploaded content" 
                              className="max-w-full h-auto"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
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
                  {selectedImage && (
                    <div className="mb-3 flex items-center gap-2 p-2 bg-zinc-50 rounded-xl border border-zinc-100">
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-zinc-200">
                        <img 
                          src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <button 
                          onClick={() => setSelectedImage(null)}
                          className="absolute top-0.5 right-0.5 bg-black/50 text-white rounded-full p-0.5 hover:bg-black/70 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-xs text-zinc-500 font-medium truncate flex-1">
                        Screenshot ready to send
                      </span>
                    </div>
                  )}
                  <div className="relative flex items-center gap-2">
                    <div className="relative flex-1">
                      <label htmlFor="chat-input" className="sr-only">Ask Rizzo's AI anything</label>
                      <input
                        id="chat-input"
                        name="chat-input"
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Ask Rizzo's AI anything..."
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-red-500 transition-colors"
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <input 
                          type="file"
                          id="image-upload"
                          className="hidden"
                          accept="image/*"
                          onChange={handleImageUpload}
                        />
                        <button
                          onClick={() => document.getElementById('image-upload')?.click()}
                          className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors"
                          title="Upload screenshot"
                        >
                          <ImageIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={handleSend}
                      disabled={(!input.trim() && !selectedImage) || isLoading}
                      className="p-3 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-600/20"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-center text-zinc-400 mt-3 font-medium">
                    Powered by Hugging Face Zephyr 7B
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
