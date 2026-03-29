import { Download, FileText, Terminal, Shield, Zap, Database, Code, Play, CheckCircle2, ArrowRight, Rocket } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';

export default function ExportTool() {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch('/api/project/export');
      if (!response.ok) throw new Error('Failed to export project');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rizzosaiproject.zip';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      alert('Failed to download project. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          Project Export & Setup
        </h1>
        <p className="text-zinc-500 text-lg">
          Download the entire RizzoSAI source code and follow the instructions to set it up on your own server.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Download Card */}
        <div className="lg:col-span-1 p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center space-y-6">
          <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center text-red-600">
            <Download className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-zinc-900">Download Source</h3>
            <p className="text-sm text-zinc-500 mt-2">Get the complete project as a ZIP file.</p>
          </div>
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isDownloading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Zipping Project...
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                Download .ZIP
              </>
            )}
          </button>
        </div>

        {/* Setup Instructions */}
        <div className="lg:col-span-2 p-8 rounded-3xl bg-zinc-900 text-white shadow-xl space-y-8">
          <div className="flex items-center gap-3">
            <Terminal className="w-8 h-8 text-red-500" />
            <h3 className="text-2xl font-bold">Setup Instructions</h3>
          </div>

          <div className="space-y-6">
            <div className="flex gap-4">
              <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center text-red-500 font-bold shrink-0">1</div>
              <div className="space-y-2">
                <h4 className="font-bold text-lg">Firebase Configuration</h4>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Create a project at <a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer" className="text-red-400 hover:underline">Firebase Console</a>. 
                  Enable Firestore and Auth. Download your <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">serviceAccountKey.json</code> and 
                  <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">firebase-applet-config.json</code>.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center text-red-500 font-bold shrink-0">2</div>
              <div className="space-y-2">
                <h4 className="font-bold text-lg">Environment Variables</h4>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Create a <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">.env</code> file in the root directory. 
                  Add your <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">GEMINI_API_KEY</code> and other secrets as shown in the README.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center text-red-500 font-bold shrink-0">3</div>
              <div className="space-y-2">
                <h4 className="font-bold text-lg">Install & Run</h4>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Run <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">npm install</code> followed by 
                  <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">npm run dev</code>. 
                  Your app will be live at <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-red-300">localhost:3000</code>.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-500 text-xs">
              <Shield className="w-4 h-4" />
              <span>All sensitive files are excluded from the export for your security.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { title: 'Full Stack', desc: 'Express backend with React frontend.', icon: Database },
          { title: 'AI Powered', icon: Zap, desc: 'Integrated with Gemini 1.5 Pro.' },
          { title: 'Ready to Deploy', icon: Rocket, desc: 'Optimized for Cloud Run & Docker.' }
        ].map((item, i) => (
          <div key={i} className="p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-4">
            <div className="w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center text-zinc-400">
              <item.icon className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-zinc-900">{item.title}</h4>
            <p className="text-sm text-zinc-500">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
