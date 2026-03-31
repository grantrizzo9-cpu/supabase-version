import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { auth, db } from '../../../firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';
import { Send, Loader2, Bot, User, Sparkles, Trash2 } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { cn } from '../../../lib/utils';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function ClaudeConsole() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string, timestamp: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, `users/${auth.currentUser.uid}/claude-messages`),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedMessages = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          role: data.role,
          content: data.content,
          timestamp: data.timestamp || (data.createdAt ? new Date(data.createdAt.seconds * 1000).toLocaleTimeString() : new Date().toLocaleTimeString())
        };
      });
      setMessages(loadedMessages);
    }, (error) => {
      console.error("Error loading Claude messages:", error);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleClearChat = async () => {
    if (!auth.currentUser || messages.length === 0 || isClearing) return;
    if (!confirm('Are you sure you want to clear your chat history with Claude?')) return;

    setIsClearing(true);
    try {
      const q = query(collection(db, `users/${auth.currentUser.uid}/claude-messages`));
      const snapshot = await getDocs(q);
      
      const batch = writeBatch(db);
      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
    } catch (err) {
      console.error('Error clearing chat:', err);
    } finally {
      setIsClearing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    const timestamp = new Date().toLocaleTimeString();
    setInput('');
    
    const newUserMsg = { role: 'user' as const, content: userMsg, timestamp };
    // Optimistic update is handled by onSnapshot if we write to Firestore
    // But for better UX during AI thinking, we keep local state if needed
    // However, onSnapshot will trigger anyway.
    
    setIsLoading(true);

    try {
      if (auth.currentUser) {
        try {
          await addDoc(collection(db, `users/${auth.currentUser.uid}/claude-messages`), {
            ...newUserMsg,
            createdAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/claude-messages`);
        }
      }

      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      const response = await generateText(
        userMsg, 
        "You are Claude 3.5 Sonnet, a highly capable and nuanced AI assistant. You are integrated into the Rizzos AI platform. Respond in a helpful, concise, and professional manner. If the user asks you to build or generate a website, explain that you can provide the code here, but for a full interactive building experience with live preview, they should use the 'Rizzos AI Website Generator' tool in the sidebar.",
        undefined,
        'claude',
        history,
        undefined,
        1,
        undefined,
        4096
      );
      
      const aiMsg = { 
        role: 'ai' as const, 
        content: response || 'No response from Claude.', 
        timestamp: new Date().toLocaleTimeString() 
      };

      if (auth.currentUser) {
        try {
          await addDoc(collection(db, `users/${auth.currentUser.uid}/claude-messages`), {
            ...aiMsg,
            createdAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/claude-messages`);
        }
      }
    } catch (err: any) {
      console.error('Claude Error:', err);
      let errorMsg = err.message || 'Failed to communicate with Claude.';
      
      // Check for specific error types
      if (errorMsg.includes('Anthropic API Key missing')) {
        errorMsg = "Your Anthropic API key is missing. Please go to Settings > Secrets to configure it.";
      } else if (errorMsg.includes('Claude Error:')) {
        errorMsg = `Claude API Error: ${errorMsg.replace('Claude Error:', '').trim()}`;
      } else if (errorMsg.includes('Missing or insufficient permissions')) {
        errorMsg = "You don't have permission to save messages. Please try logging out and back in.";
      }

      // Add error message to local state only (don't save to Firestore usually)
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: `⚠️ **Error:** ${errorMsg}`, 
        timestamp: new Date().toLocaleTimeString() 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-zinc-900">Claude 3.5 Sonnet</h3>
            <p className="text-xs text-zinc-500 font-medium">Anthropic's most intelligent model</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleClearChat}
            disabled={messages.length === 0 || isClearing}
            className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-30"
            title="Clear Chat"
          >
            {isClearing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </button>
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Connected</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
            <Bot className="w-12 h-12 text-zinc-300" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-900 uppercase tracking-widest">Start a conversation</p>
              <p className="text-xs text-zinc-500">Claude is ready to help with creative writing, analysis, and more.</p>
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={cn("flex gap-4", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                msg.role === 'user' ? "bg-red-100 text-red-600" : "bg-zinc-900 text-white"
              )}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={cn(
                "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                msg.role === 'user' ? "bg-red-50 text-zinc-800" : "bg-zinc-50 text-zinc-800"
              )}>
                <div className="prose prose-sm max-w-none prose-zinc">
                  <ReactMarkdown>
                    {msg.content}
                  </ReactMarkdown>
                </div>
                <span className="text-[10px] text-zinc-400 mt-2 block font-medium">{msg.timestamp}</span>
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex gap-4">
            <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-zinc-50 p-4 rounded-2xl flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />
              <span className="text-xs text-zinc-400 font-medium italic">Claude is thinking...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="p-6 border-t border-zinc-100">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Ask Claude anything..."
            rows={1}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl px-5 py-4 pr-16 text-zinc-900 text-sm focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/5 transition-all resize-none"
            disabled={isLoading}
          />
          <button 
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all disabled:bg-zinc-200 shadow-lg shadow-red-600/20"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-[10px] text-zinc-400 mt-3 text-center font-medium">
          Claude 3.5 Sonnet may provide inaccurate information. Verify important facts.
        </p>
      </div>
    </div>
  );
}
