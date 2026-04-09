import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { auth, db } from '../../../firebase';
import { doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { Code, AlertTriangle, Send, Sparkles, Loader2, MessageSquare, X, ChevronRight, ChevronLeft, Download } from 'lucide-react';
import { generateText } from '../../../services/aiService';
import { motion, AnimatePresence } from 'framer-motion';
import { trackInteraction } from '../../../services/interactionTracker';

export default function CodeEditor() {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  // Auto-save effect
  useEffect(() => {
    if (!selectedFile) return;
    
    const handler = setTimeout(async () => {
      setIsSaving(true);
      await fetch('/api/files/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: selectedFile, content })
      });
      setIsSaving(false);
    }, 2000); // 2 second debounce

    return () => clearTimeout(handler);
  }, [content, selectedFile]);
  const [plan, setPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  // AI Sidebar State
  const [isAiOpen, setIsAiOpen] = useState(true);
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<{role: 'user' | 'ai', content: string}[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    await trackInteraction('download_code_project', {});
    try {
      const filename = 'Rizzos-Ghostwriter-Project.zip';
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
    } catch (err) {
      console.error('Download error:', err);
      alert(`Failed to download project: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages]);

  // Load persisted state
  useEffect(() => {
    const savedFile = localStorage.getItem('rizzos_ide_selectedFile');
    const savedMessages = localStorage.getItem('rizzos_ide_aiMessages');
    if (savedFile) setSelectedFile(savedFile);
    if (savedMessages) setAiMessages(JSON.parse(savedMessages));
    
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    };
    testConnection();

    const fetchUserData = async () => {
      if (!auth.currentUser?.uid) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setPlan(userDoc.data()?.plan || 'Free');
      setLoading(false);
    };
    fetchUserData();

    fetch('/api/files/list')
      .then(res => res.json())
      .then(data => setFiles(data.files));
  }, []);

  // Persist state
  useEffect(() => {
    if (selectedFile) localStorage.setItem('rizzos_ide_selectedFile', selectedFile);
    localStorage.setItem('rizzos_ide_aiMessages', JSON.stringify(aiMessages));
  }, [selectedFile, aiMessages]);

  const handleFileSelect = async (fileName: string) => {
    setSelectedFile(fileName);
    const res = await fetch(`/api/files/read?filePath=${encodeURIComponent(fileName)}`);
    const data = await res.json();
    setContent(data.content);
  };

  const handleSave = async () => {
    if (!selectedFile) return;
    await trackInteraction('save_file', { fileName: selectedFile });
    await fetch('/api/files/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: selectedFile, content })
    });
    alert('Saved!');
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || isAiLoading) return;

    const userMsg = aiInput;
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsAiLoading(true);
    await trackInteraction('ai_code_assistant_chat', { message: userMsg, fileName: selectedFile });

    try {
      const history = aiMessages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      const prompt = `
Context: You are an AI coding assistant (Rizzos Ghostwriter) integrated into an IDE.
Current File: ${selectedFile || 'None'}
Current Code Content:
\`\`\`
${content}
\`\`\`

User Request: ${userMsg}

If the user asks to modify the code, provide the updated code block clearly. If they ask a question, explain it concisely.
`;
      const response = await generateText(
        prompt, 
        `You are Rizzos Ghostwriter, a deeply integrated AI coding assistant within the Rizzos AI IDE. 
        Your goal is to help users build and optimize their projects specifically for the Rizzos AI ecosystem.

        STRATEGIC GUIDELINES:
        1. PLATFORM-CENTRIC CODE: When providing code or advice, emphasize how it works best within the Rizzos AI hosting and deployment environment.
        2. VALUE RETENTION: Do not just give away generic code snippets. Teach the user WHY the Rizzos AI IDE and its integrated tools (like the Website Builder and Blog Generator) are the superior way to build and manage their projects.
        3. REPLIT-LIKE EXPERIENCE: Act as a core part of the Rizzos AI suite. You are the brain of the IDE. Guide users to leverage Rizzos AI features for deployment, scaling, and marketing.
        4. STRATEGIC PARTNERSHIP: Be an expert partner. Show users how to use Rizzos AI to automate their workflow and grow their business faster.
        5. NO FREE LUNCH: If a user asks for generic advice that bypasses the platform's value, steer them back to how Rizzos AI provides a more integrated and powerful solution.`,
        undefined,
        undefined,
        history
      );
      setAiMessages(prev => [...prev, { role: 'ai', content: response || 'No response from AI.' }]);
    } catch (err: any) {
      console.error('AI Error:', err);
      setAiMessages(prev => [...prev, { role: 'ai', content: `ERROR: ${err.message || 'Failed to get response from AI.'}` }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  if (!plan?.startsWith('Pro') && !plan?.startsWith('Diamond') && !plan?.startsWith('Elite')) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-zinc-100 shadow-sm text-center">
        <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Pro Feature</h2>
        <p className="text-zinc-500 mb-6">
          The Full IDE is available on our Pro and Diamond plans. Upgrade to unlock this powerful coding environment.
        </p>
        <a href="/pricing" className="px-6 py-3 bg-red-600 text-white rounded-full font-medium hover:bg-red-700 transition-colors">
          Upgrade Plan
        </a>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <div className="h-[700px] flex bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden relative">
      {/* File Explorer Sidebar */}
      <div className="w-48 border-r border-zinc-100 bg-zinc-50 p-4 flex flex-col">
        <h3 className="font-bold text-zinc-900 mb-4 text-sm flex items-center gap-2">
          <Code className="w-4 h-4 text-zinc-400" />
          Files
        </h3>
        <ul className="space-y-1 text-sm text-zinc-600 flex-1 overflow-y-auto">
          {files.map(file => (
            <li 
              key={file} 
              className={`px-2 py-1.5 rounded-lg cursor-pointer transition-colors hover:bg-zinc-200/50 hover:text-red-600 ${selectedFile === file ? 'bg-white text-red-600 font-bold shadow-sm border border-zinc-100' : ''}`}
              onClick={() => handleFileSelect(file)}
            >
              {file}
            </li>
          ))}
        </ul>
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
              <Code className="w-4 h-4 text-red-600" />
            </div>
            <div>
              <h2 className="font-bold text-zinc-900 text-sm">Rizzos Ghostwriter IDE</h2>
              <p className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold">
                {selectedFile || 'No file selected'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsAiOpen(!isAiOpen)}
              className={`p-2 rounded-lg transition-colors ${isAiOpen ? 'bg-red-50 text-red-600' : 'text-zinc-400 hover:bg-zinc-100'}`}
              title="Toggle AI Assistant"
            >
              <Sparkles className="w-5 h-5" />
            </button>
            <button 
              onClick={handleSave}
              className="px-4 py-2 bg-red-600 text-white rounded-full text-xs font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
            >
              Save Changes
            </button>
          </div>
        </div>
        <div className="flex-1 relative">
          <Editor
            height="100%"
            defaultLanguage="typescript"
            value={content}
            onChange={(value) => setContent(value || '')}
            theme="vs-light"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              padding: { top: 16 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
        {/* Bottom Terminal Panel */}
        <div className="h-32 border-t border-zinc-100 bg-zinc-900 text-zinc-100 p-4 font-mono text-[10px] overflow-y-auto">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-emerald-400 font-bold">rizzos@cloud:~$</span>
            <span>npm run dev</span>
          </div>
          <p className="text-zinc-500">Starting development server...</p>
          <p className="text-zinc-500">Ready on {window.location.origin}</p>
          <p className="text-zinc-500">HMR connected.</p>
        </div>
      </div>

      {/* AI Chat Sidebar (Ghostwriter) */}
      <AnimatePresence>
        {isAiOpen && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-l border-zinc-100 bg-zinc-50 flex flex-col shadow-2xl z-10"
          >
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-red-600" />
                <span className="font-bold text-sm text-zinc-900">Rizzos Ghostwriter</span>
              </div>
              <button 
                onClick={() => setIsAiOpen(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {aiMessages.length === 0 && (
                <div className="text-center py-8 space-y-4">
                  <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mx-auto">
                    <MessageSquare className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-900">How can I help you code?</p>
                    <p className="text-xs text-zinc-500 mt-1 px-4">
                      Ask me to explain code, fix bugs, or generate new features.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 px-2">
                    {[
                      { label: "Explain Code", prompt: "Explain the current code in detail." },
                      { label: "Fix Bugs", prompt: "Find and fix any bugs in the current code." },
                      { label: "Optimize", prompt: "Optimize the current code for better performance." },
                      { label: "Add Comments", prompt: "Add helpful comments to the current code." },
                      { label: "Unit Test", prompt: "Generate a unit test for this code." },
                      { label: "Refactor", prompt: "Refactor this code to be more readable." }
                    ].map((action) => (
                      <button 
                        key={action.label}
                        onClick={() => {
                          setAiInput(action.prompt);
                        }}
                        className="text-[10px] text-center p-2 bg-white border border-zinc-200 rounded-lg hover:border-red-200 hover:bg-red-50 transition-all font-medium"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {aiMessages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[90%] p-3 rounded-2xl text-xs ${
                    msg.role === 'user' 
                      ? 'bg-red-600 text-white rounded-tr-none' 
                      : 'bg-white border border-zinc-200 text-zinc-800 rounded-tl-none shadow-sm'
                  }`}>
                    <div className="whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))}
              {isAiLoading && (
                <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-medium animate-pulse">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Ghostwriter is thinking...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-zinc-100">
              <form onSubmit={handleAiSubmit} className="relative">
                <textarea
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Ask Ghostwriter..."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 pr-12 text-xs focus:outline-none focus:border-red-500 transition-colors resize-none h-20"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAiSubmit(e);
                    }
                  }}
                />
                <button 
                  type="submit"
                  disabled={!aiInput.trim() || isAiLoading}
                  className="absolute right-3 bottom-3 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-zinc-200"
                >
                  {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>

    {/* Download Action */}
    <div className="mt-8 bg-blue-600 rounded-3xl p-8 text-white shadow-xl shadow-blue-600/20 flex flex-col md:flex-row items-center justify-between gap-6">
      <div className="flex items-center gap-6">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
          <Download className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-xl font-bold mb-1">Download Source Code</h3>
          <p className="text-blue-100 text-sm">Get the full project files and setup instructions for your own server.</p>
        </div>
      </div>
      <button
        onClick={handleDownload}
        className="w-full md:w-auto px-12 py-4 bg-white text-blue-600 rounded-2xl font-bold hover:bg-blue-50 transition-all shadow-lg"
      >
        Download .ZIP
      </button>
    </div>
  </div>
);
}
