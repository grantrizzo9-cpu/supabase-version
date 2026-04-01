import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { auth, db } from '../../../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Cpu, Send, Loader2, FileArchive, Monitor, Code, Trash2 } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { cn } from '../../../lib/utils';
import { trackInteraction } from '../../../services/interactionTracker';

// Define OperationType and FirestoreErrorInfo interfaces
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
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | undefined;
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

export default function RizzosAIWebsiteGenerator() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string, timestamp: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [engineStatus, setEngineStatus] = useState<'idle' | 'processing' | 'optimizing'>('idle');
  const [generatedFiles, setGeneratedFiles] = useState<{path: string, content: string}[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'code' | 'preview'>('code');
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
    const timestamp = new Date().toLocaleTimeString();
    setInput('');
    
    const newUserMsg = { role: 'user' as const, content: userMsg, timestamp };
    setMessages(prev => [...prev, newUserMsg]);
    setIsLoading(true);
    setEngineStatus('processing');
    await trackInteraction('ai_website_generator_chat', { message: userMsg });

    try {
      if (auth.currentUser) {
        try {
          await addDoc(collection(db, `users/${auth.currentUser.uid}/ai-engine-messages`), {
            ...newUserMsg,
            createdAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/ai-engine-messages`);
        }
      }

      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      // Check if user is asking for a cooking app
      const tools = userMsg.toLowerCase().includes('cooking app') ? [{ googleSearch: {} }] : undefined;

      const response = await generateText(
        userMsg, 
        "You are Rizzos AI Website Generator, a high-performance AI processing unit designed for building full-stack applications. When you provide code, wrap it in markdown code blocks. To specify a filename for a code block, put 'filename: path/to/file.ext' on the first line inside the code block.",
        undefined,
        undefined,
        history,
        localStorage.getItem('gemini_api_key') || undefined,
        1,
        tools // Pass tools here
      );
      
      let cleanedResponse = response || 'No response from engine.';
      const codeBlocks = cleanedResponse.matchAll(/```[\s\S]*?```/g);
      const filesToSave: { path: string, content: string }[] = [];
      
      for (const match of codeBlocks) {
        const block = match[0];
        const content = block.replace(/```(?:typescript|javascript|tsx|jsx|html|css)?\s*(?:filename:?\s*([^\n]+))?\n/, '').replace(/```$/, '');
        let filename = 'App.tsx';
        const filenameMatch = block.match(/filename:?\s*([^\n]+)/);
        if (filenameMatch) filename = filenameMatch[1].trim();
        filesToSave.push({ path: filename, content });
      }

      cleanedResponse = cleanedResponse.replace(/```[\s\S]*?```/g, '');

      if (filesToSave.length > 0) {
        setGeneratedFiles(filesToSave);
        setSelectedFile(filesToSave[0].path);
      }
      
      setEngineStatus('optimizing');
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const aiMsg = { role: 'ai' as const, content: cleanedResponse, timestamp: new Date().toLocaleTimeString() };

      if (auth.currentUser) {
        try {
          await addDoc(collection(db, `users/${auth.currentUser.uid}/ai-engine-messages`), {
            ...aiMsg,
            createdAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/ai-engine-messages`);
        }
      }

      setMessages(prev => [...prev, aiMsg]);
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

  const getPreviewContent = () => {
    const file = generatedFiles.find(f => f.path === selectedFile);
    if (!file) return '';
    
    // Simple HTML wrapper if it's not a full HTML file
    if (!file.content.toLowerCase().includes('<html>')) {
      return `<html><body>${file.content}</body></html>`;
    }
    return file.content;
  };

  return (
    <div className="flex h-full bg-zinc-50 text-zinc-900 overflow-hidden">
      {/* Left: Chat/Engine */}
      <div className="w-1/3 flex flex-col border-r border-zinc-200 bg-white">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {messages.map((msg, i) => (
            <div key={i} className={cn("flex flex-col gap-2", msg.role === 'user' ? "items-end" : "items-start")}>
              <div className={cn(
                "max-w-[90%] p-4 rounded-lg text-sm leading-relaxed",
                msg.role === 'user' ? "bg-red-600 text-white" : "bg-white border border-zinc-200 text-zinc-800"
              )}>
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-3 text-red-600 text-[10px] font-mono animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{engineStatus === 'processing' ? 'EXECUTING NEURAL PATHWAYS...' : 'OPTIMIZING OUTPUT TENSORS...'}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
        
        {/* Input Area */}
        <div className="p-6 bg-white border-t border-zinc-200">
          <form onSubmit={handleSubmit} className="relative group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter command..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-4 text-zinc-900 font-mono text-xs focus:outline-none focus:border-red-500 transition-all"
              disabled={isLoading}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-2">
              <button
                type="button"
                onClick={() => setMessages([])}
                disabled={messages.length === 0 || isLoading}
                className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-30"
                title="Clear Chat"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button 
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all disabled:bg-zinc-200"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Middle: Code Viewer */}
      <div className="flex-1 border-r border-zinc-200 flex flex-col">
        <div className="h-10 border-b border-zinc-200 flex items-center justify-between px-4">
          <div className="flex items-center text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            <Code className="w-3 h-3 mr-2" /> {viewMode === 'code' ? 'Code Viewer' : 'Live Preview'}
          </div>
          <div className="flex bg-zinc-100 rounded-lg p-0.5">
            <button 
              onClick={() => setViewMode('code')}
              className={cn("px-3 py-1 rounded-md text-[10px] font-bold uppercase", viewMode === 'code' ? "bg-white shadow-sm" : "text-zinc-500")}
            >Code</button>
            <button 
              onClick={() => setViewMode('preview')}
              className={cn("px-3 py-1 rounded-md text-[10px] font-bold uppercase", viewMode === 'preview' ? "bg-white shadow-sm" : "text-zinc-500")}
            >Preview</button>
            <button 
              onClick={async () => {
                const projectName = prompt('Enter a project name for Cloudflare Pages:');
                if (!projectName) return;
                
                setIsLoading(true);
                await trackInteraction('deploy_to_cloudflare', { projectName });
                try {
                  const response = await fetch('/api/deploy-to-cloudflare', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ projectName, files: generatedFiles })
                  });
                  const data = await response.json();
                  if (data.success) {
                    alert('Deployment successful! URL: ' + data.url);
                  } else {
                    alert('Deployment failed: ' + data.error);
                  }
                } catch (err) {
                  alert('Deployment error');
                } finally {
                  setIsLoading(false);
                }
              }}
              className="px-3 py-1 rounded-md text-[10px] font-bold uppercase bg-red-600 text-white shadow-sm hover:bg-red-700"
            >Deploy to Cloudflare</button>
          </div>
        </div>
        <div className="flex-1 p-6 font-mono text-xs overflow-auto custom-scrollbar">
          {selectedFile ? (
            viewMode === 'code' ? (
              <pre className="text-zinc-700">
                <code>{generatedFiles.find(f => f.path === selectedFile)?.content}</code>
              </pre>
            ) : (
              <iframe 
                srcDoc={getPreviewContent()} 
                className="w-full h-full border-0 bg-white"
                title="Preview"
              />
            )
          ) : (
            <div className="flex flex-col items-center justify-center text-zinc-300 space-y-4 h-full">
              <Monitor className="w-16 h-16 opacity-20" />
              <p className="text-xs uppercase tracking-widest opacity-50">Select a file to view source</p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Project Explorer */}
      <div className="w-1/5 p-4 flex flex-col">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-4">Explorer</h2>
        <div className="space-y-1">
          {generatedFiles.map((file, index) => (
            <button
              key={file.path + '-' + index}
              onClick={() => setSelectedFile(file.path)}
              className={cn(
                "w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] transition-all",
                selectedFile === file.path ? "bg-zinc-200 text-zinc-900" : "text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700"
              )}
            >
              <FileArchive className="w-3 h-3" />
              <span className="truncate">{file.path}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
