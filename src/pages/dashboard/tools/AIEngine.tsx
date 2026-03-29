import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { auth, db } from '../../../firebase';
import { collection, addDoc, serverTimestamp, query, onSnapshot, orderBy, limit, deleteDoc, doc } from 'firebase/firestore';
import { Cpu, Send, Sparkles, Loader2, Terminal, Shield, Zap, Database, Code, Play, Download, Monitor, Smartphone, History, FileArchive, ExternalLink, Trash2, FolderOpen } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../../lib/utils';

export default function AIEngine() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string, timestamp: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [engineStatus, setEngineStatus] = useState<'idle' | 'processing' | 'optimizing'>('idle');
  const [projectName, setProjectName] = useState('My-AI-Project');
  const [downloads, setDownloads] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'computer' | 'mobile' | 'deployment'>('computer');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleFirestoreError = (error: any, operation: string, path: string) => {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
      },
      operationType: operation,
      path
    };
    console.error(`Firestore Error [${operation}]:`, JSON.stringify(errInfo));
    return errInfo;
  };

  const [generatedFiles, setGeneratedFiles] = useState<{path: string, content: string}[]>([
    { path: 'App.tsx', content: 'export default function App() { return <h1>Hello World</h1>; }' },
    { path: 'index.css', content: 'body { font-family: sans-serif; }' }
  ]);
  const [selectedFile, setSelectedFile] = useState<string | null>('App.tsx');

  useEffect(() => {
    console.log('AIEngine: useEffect auth listener');
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      console.log('AIEngine: auth state changed, user:', user);
      if (user) {
        // Fetch downloads
        const q = query(
          collection(db, `users/${user.uid}/downloads`),
          orderBy('timestamp', 'desc'),
          limit(5)
        );

        const unsubscribeSnap = onSnapshot(q, (snapshot) => {
          const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setDownloads(docs);
        }, (error) => {
          console.error('AIEngine: Firestore error for downloads:', error);
          handleFirestoreError(error, 'list', `users/${user.uid}/downloads`);
        });

        // Fetch messages
        const messagesQuery = query(
          collection(db, `users/${user.uid}/ai-engine-messages`),
          orderBy('createdAt', 'asc'),
          limit(50)
        );
        const unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
          const msgs = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              role: data.role,
              content: data.content,
              timestamp: data.timestamp
            };
          });
          if (msgs.length > 0) {
            setMessages(msgs);
            
            // Extract files from the last AI message
            const lastAiMsg = [...msgs].reverse().find(m => m.role === 'ai');
            if (lastAiMsg) {
              const codeBlocks = lastAiMsg.content.matchAll(/```(?:typescript|javascript|tsx|jsx|html|css)?\s*(?:filename:?\s*([^\n]+))?\n([\s\S]*?)```/g);
              const files: { path: string, content: string }[] = [];
              for (const match of codeBlocks) {
                let filename = match[1]?.trim() || 'App.tsx';
                let content = match[2];
                if (!match[1] && content.trim().startsWith('filename:')) {
                  const firstLineEnd = content.indexOf('\n');
                  filename = content.substring(9, firstLineEnd).trim();
                  content = content.substring(firstLineEnd + 1);
                }
                files.push({ path: filename, content });
              }
              if (files.length > 0) {
                setGeneratedFiles(files);
                setSelectedFile(files[0].path);
              }
            }
          }
        }, (error) => {
          console.error('AIEngine: Firestore error for messages:', error);
          handleFirestoreError(error, 'list', `users/${user.uid}/ai-engine-messages`);
        });

        return () => {
          unsubscribeSnap();
          unsubscribeMessages();
        };
      } else {
        console.log('AIEngine: No user logged in');
        setDownloads([]);
        setMessages([]);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  const handleDownload = async (customFilename?: string) => {
    try {
      const filename = customFilename || `${projectName.trim().replace(/\s+/g, '-') || 'My-AI-Project'}.zip`;
      const response = await fetch(`/api/user-project/export?filename=${filename}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to export project (Status: ${response.status})`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      // Save to history only if it's a new download (not re-downloading from history)
      if (!customFilename && auth.currentUser) {
        await addDoc(collection(db, `users/${auth.currentUser.uid}/downloads`), {
          name: filename,
          timestamp: serverTimestamp(),
          type: 'project-zip'
        });
      }
    } catch (err) {
      console.error('Download error:', err);
      alert(`Failed to download project: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDeleteDownload = async (id: string) => {
    if (!auth.currentUser) {
      console.error('Delete failed: No authenticated user');
      return;
    }
    
    if (!window.confirm('Are you sure you want to delete this download from your history?')) return;

    setDeletingId(id);
    setDeleteError(null);
    const path = `users/${auth.currentUser.uid}/downloads/${id}`;
    
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'downloads', id));
      setDeletingId(null);
    } catch (err: any) {
      handleFirestoreError(err, 'delete', path);
      setDeleteError(`Delete failed: ${err.message || 'Unknown error'}`);
      setDeletingId(null);
      setTimeout(() => setDeleteError(null), 5000);
    }
  };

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
    
    const newUserMsg = { 
      role: 'user' as const, 
      content: userMsg, 
      timestamp 
    };
    
    setMessages(prev => [...prev, newUserMsg]);
    setIsLoading(true);
    setEngineStatus('processing');

    try {
      if (auth.currentUser) {
        await addDoc(collection(db, `users/${auth.currentUser.uid}/ai-engine-messages`), {
          ...newUserMsg,
          createdAt: serverTimestamp()
        });
      }

      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      const response = await generateText(
        userMsg, 
        "You are Rizzos AI Engine, a high-performance AI processing unit designed for building full-stack applications. When you provide code, wrap it in markdown code blocks. To specify a filename for a code block, put 'filename: path/to/file.ext' on the first line inside the code block. I will automatically save these files to the project directory for the user to download.",
        undefined,
        undefined,
        history,
        apiKey || undefined
      );
      
      const codeBlocks = response?.matchAll(/```(?:typescript|javascript|tsx|jsx|html|css)?\s*(?:filename:?\s*([^\n]+))?\n([\s\S]*?)```/g);
      const filesToSave: { path: string, content: string }[] = [];
      
      if (codeBlocks) {
        for (const match of codeBlocks) {
          let filename = match[1]?.trim() || 'App.tsx';
          let content = match[2];
          if (!match[1] && content.trim().startsWith('filename:')) {
            const firstLineEnd = content.indexOf('\n');
            filename = content.substring(9, firstLineEnd).trim();
            content = content.substring(firstLineEnd + 1);
          }
          filesToSave.push({ path: filename, content });
        }
      }

      if (filesToSave.length > 0) {
        setGeneratedFiles(filesToSave);
        setSelectedFile(filesToSave[0].path);
        try {
          await fetch('/api/user-project/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ files: filesToSave })
          });
        } catch (err) {
          console.error('Failed to auto-save code blocks:', err);
        }
      }
      
      setEngineStatus('optimizing');
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const aiMsg = { 
        role: 'ai' as const, 
        content: response || 'No response from engine.', 
        timestamp: new Date().toLocaleTimeString() 
      };

      if (auth.currentUser) {
        await addDoc(collection(db, `users/${auth.currentUser.uid}/ai-engine-messages`), {
          ...aiMsg,
          createdAt: serverTimestamp()
        });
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

  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [showSettings, setShowSettings] = useState(false);

  const saveApiKey = (key: string) => {
    localStorage.setItem('gemini_api_key', key);
    setApiKey(key);
    setShowSettings(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-1rem)] md:h-screen bg-zinc-50 text-zinc-900 overflow-hidden">
      {/* Top Bar */}
      <div className="h-14 border-b border-zinc-200 bg-white px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-red-600" />
            <span className="text-sm font-bold tracking-tight">AI ENGINE <span className="text-zinc-400 font-mono text-xs ml-2">v1.0.0</span></span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 px-4 py-1.5 bg-zinc-100 text-zinc-700 text-xs font-bold rounded-lg hover:bg-zinc-200 transition-all"
          >
            <Shield className="w-3.5 h-3.5" />
            {apiKey ? 'API Key Set' : 'Configure API Key'}
          </button>
          <button
            onClick={() => handleDownload()}
            className="flex items-center gap-2 px-4 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-6">
          <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md space-y-4">
            <h2 className="text-xl font-bold">Configure API Key</h2>
            <p className="text-sm text-zinc-500">Enter your Gemini API key to use the engine.</p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500"
              placeholder="Enter API Key"
            />
            <div className="flex gap-3">
              <button onClick={() => setShowSettings(false)} className="flex-1 px-4 py-2 bg-zinc-100 rounded-xl font-bold">Cancel</button>
              <button onClick={() => saveApiKey(apiKey)} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl font-bold">Save Key</button>
            </div>
          </div>
        </div>
      )}


      {/* Main Studio Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane: Chat/Engine */}
        <div className="w-[30%] flex flex-col border-r border-zinc-200 bg-white">
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-zinc-400 space-y-6">
                <div className="w-20 h-20 bg-zinc-50 rounded-[2rem] border border-zinc-200 flex items-center justify-center">
                  <Cpu className="w-10 h-10 opacity-20" />
                </div>
                <div className="text-center space-y-2">
                  <p className="text-zinc-900 font-bold tracking-tight">System Initialized</p>
                  <p className="text-[10px] uppercase tracking-widest text-zinc-500">Waiting for command input...</p>
                </div>
                <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                  {["Build a landing page", "Create a blog API", "Run security audit", "Optimize performance"].map(cmd => (
                    <button 
                      key={cmd}
                      onClick={() => setInput(cmd)}
                      className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-[10px] text-zinc-600 hover:text-zinc-900 hover:border-zinc-300 transition-all text-left"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={cn(
                "flex flex-col gap-2",
                msg.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className="flex items-center gap-2 text-[9px] text-zinc-400 font-mono uppercase tracking-widest">
                  {msg.role === 'user' ? 'Operator' : 'Engine'} • {msg.timestamp}
                </div>
                <div className={cn(
                  "max-w-[90%] p-4 rounded-2xl text-sm leading-relaxed",
                  msg.role === 'user' 
                    ? "bg-red-600 text-white" 
                    : "bg-zinc-100 text-zinc-800"
                )}>
                  <div className="whitespace-pre-wrap font-mono text-xs">
                    {msg.content}
                  </div>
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
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-mono text-xs">
                {'>'}
              </div>
              <input
                type="text"
                id="command-input"
                name="command"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter command..."
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-10 pr-12 py-4 text-zinc-900 font-mono text-xs focus:outline-none focus:border-red-500 transition-all"
                disabled={isLoading}
              />
              <button 
                type="submit"
                disabled={!input.trim() || isLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all disabled:bg-zinc-200 disabled:text-zinc-400"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>

        {/* Middle Pane: Code Viewer */}
        <div className="flex-1 flex flex-col bg-white border-r border-zinc-200">
          <div className="h-10 bg-zinc-50 border-b border-zinc-200 flex items-center px-4 gap-4 overflow-x-auto scrollbar-hide">
            <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mr-4">
              <Code className="w-3 h-3" />
              Code Viewer
            </div>
            {generatedFiles.map(file => (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file.path)}
                className={cn(
                  "px-3 h-full flex items-center gap-2 text-[10px] font-medium transition-all border-b-2",
                  selectedFile === file.path 
                    ? "text-red-600 border-red-600 bg-red-50" 
                    : "text-zinc-500 border-transparent hover:text-zinc-700"
                )}
              >
                {file.path}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-auto p-6 font-mono text-xs leading-relaxed custom-scrollbar">
            {selectedFile ? (
              <pre className="text-zinc-700">
                <code>{generatedFiles.find(f => f.path === selectedFile)?.content}</code>
              </pre>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-zinc-300 space-y-4">
                <Monitor className="w-16 h-16 opacity-20" />
                <p className="text-xs uppercase tracking-widest opacity-50">Select a file to view source</p>
              </div>
            )}
          </div>
          {/* Instructions Panel */}
          <div className="h-48 border-t border-zinc-200 bg-white p-6 overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                <History className="w-3 h-3" />
                Deployment Guide
              </div>
              <div className="flex gap-2">
                {['computer', 'mobile', 'deployment'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={cn(
                      "px-2 py-1 rounded text-[9px] font-bold uppercase transition-all",
                      activeTab === tab ? "bg-red-600 text-white" : "bg-zinc-100 text-zinc-500 hover:text-zinc-700"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeTab === 'computer' && (
                <>
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-500">1</div>
                    <p className="text-[10px] text-zinc-600 leading-relaxed">Export ZIP and extract to your local machine.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-500">2</div>
                    <p className="text-[10px] text-zinc-600 leading-relaxed">Run <code className="text-red-600">npm install</code> then <code className="text-red-600">npm run dev</code>.</p>
                  </div>
                </>
              )}
              {activeTab === 'mobile' && (
                <>
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-500">1</div>
                    <p className="text-[10px] text-zinc-600 leading-relaxed">Save to Files/Downloads and use <span className="text-zinc-900">Acode</span> or <span className="text-zinc-900">Koder</span>.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-500">2</div>
                    <p className="text-[10px] text-zinc-600 leading-relaxed">Use <span className="text-zinc-900">Replit</span> for a full mobile dev environment.</p>
                  </div>
                </>
              )}
              {activeTab === 'deployment' && (
                <>
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-500">1</div>
                    <p className="text-[10px] text-zinc-600 leading-relaxed">Push to GitHub and connect to <span className="text-zinc-900">Vercel</span> or <span className="text-zinc-900">Netlify</span>.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-500">2</div>
                    <p className="text-[10px] text-zinc-600 leading-relaxed">Your app will be live at a custom <span className="text-zinc-900">.vercel.app</span> URL.</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Pane: Project Explorer */}
        <div className="w-[20%] flex flex-col bg-zinc-50 p-4 space-y-4">
          <div className="space-y-1">
            <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Explorer</p>
            {generatedFiles.length === 0 ? (
              <p className="text-[10px] text-zinc-400 italic">No files generated yet.</p>
            ) : (
              generatedFiles.map(file => (
                <button
                  key={file.path}
                  onClick={() => setSelectedFile(file.path)}
                  className={cn(
                    "w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] transition-all",
                    selectedFile === file.path ? "bg-zinc-200 text-zinc-900" : "text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700"
                  )}
                >
                  <FileArchive className="w-3 h-3" />
                  <span className="truncate">{file.path}</span>
                </button>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-zinc-200">
            <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-2">History</p>
            <div className="space-y-1">
              {downloads.map(dl => (
                <div key={dl.id} className="flex items-center justify-between group">
                  <button 
                    onClick={() => handleDownload(dl.name)}
                    className="text-[10px] text-zinc-500 truncate max-w-[100px] hover:text-red-600 transition-all"
                  >
                    {dl.name}
                  </button>
                  <button 
                    onClick={() => handleDeleteDownload(dl.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-red-600 transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
