import { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { auth, db } from '../../../firebase';
import { doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { Code, AlertTriangle } from 'lucide-react';

export default function CodeEditor() {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [plan, setPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

  const handleFileSelect = async (fileName: string) => {
    setSelectedFile(fileName);
    const res = await fetch(`/api/files/read?filePath=${encodeURIComponent(fileName)}`);
    const data = await res.json();
    setContent(data.content);
  };

  const handleSave = async () => {
    if (!selectedFile) return;
    await fetch('/api/files/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: selectedFile, content })
    });
    alert('Saved!');
  };

  if (loading) return <div>Loading...</div>;

  if (plan !== 'Pro' && plan !== 'Diamond') {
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
    <div className="h-[600px] flex bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden">
      {/* File Explorer Sidebar */}
      <div className="w-48 border-r border-zinc-100 bg-zinc-50 p-4">
        <h3 className="font-bold text-zinc-900 mb-4 text-sm">Files</h3>
        <ul className="space-y-2 text-sm text-zinc-600">
          {files.map(file => (
            <li 
              key={file} 
              className={`cursor-pointer hover:text-red-600 ${selectedFile === file ? 'text-red-600 font-bold' : ''}`}
              onClick={() => handleFileSelect(file)}
            >
              {file}
            </li>
          ))}
        </ul>
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code className="w-5 h-5 text-red-600" />
            <h2 className="font-bold text-zinc-900">AI Code Editor</h2>
          </div>
          <button 
            onClick={handleSave}
            className="px-4 py-2 bg-red-600 text-white rounded-full text-sm font-medium hover:bg-red-700 transition-colors"
          >
            Save
          </button>
        </div>
        <div className="flex-1">
          <Editor
            height="100%"
            defaultLanguage="typescript"
            value={content}
            onChange={(value) => setContent(value || '')}
            theme="vs-light"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              padding: { top: 16 }
            }}
          />
        </div>
        {/* Bottom Terminal Panel */}
        <div className="h-32 border-t border-zinc-100 bg-zinc-900 text-zinc-100 p-4 font-mono text-xs overflow-y-auto">
          <p className="text-emerald-400">$ npm run dev</p>
          <p>Server running on {window.location.origin}</p>
        </div>
      </div>
    </div>
  );
}
