import { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { Shield, AlertTriangle, CheckCircle, Search, Terminal, Download, Trash2 } from 'lucide-react';

interface SecurityLog {
  id: string;
  ip: string;
  path: string;
  timestamp: Timestamp;
  allowed: boolean;
  userAgent: string;
}

export default function AdminSecurityBot() {
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(collection(db, 'admin_access_logs'), orderBy('timestamp', 'desc'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SecurityLog)));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [logs]);

  const askBot = async () => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY || '';
      const ai = new GoogleGenAI({ apiKey });
      const logsText = logs.map(l => ({
        time: l.timestamp?.toDate().toISOString(),
        ip: l.ip,
        status: l.allowed ? 'ALLOWED' : 'BLOCKED',
        path: l.path,
        ua: l.userAgent
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `You are a Senior Security Analyst for RizzoSAI. Analyze these recent admin access logs and answer the user's question.
        
        Context:
        - The admin panel is at /admin871
        - Access is restricted by IP Whitelist and a Secret Code.
        - BLOCKED entries mean the IP was not in the whitelist.
        
        Recent Logs (Last 100):
        ${JSON.stringify(logsText, null, 2)}
        
        User Question: ${question}`,
        config: {
          maxOutputTokens: 2048,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      });
      setAnswer(response.text || 'I could not generate a security analysis at this time.');
    } catch (error: any) {
      if (error?.message?.includes('API_KEY_INVALID') || error?.message?.includes('expired')) {
        setAnswer('Your Gemini API key is invalid or expired. Please update it in the App Settings (Gear Icon > Secrets).');
      } else {
        console.error(error);
        setAnswer('Security Bot Error: Failed to reach the AI analysis engine. Check your API key.');
      }
    } finally {
      setLoading(false);
    }
  };

  const exportLogs = () => {
    const csv = [
      ['Timestamp', 'IP Address', 'Path', 'Status', 'User Agent'].join(','),
      ...logs.map(l => [
        l.timestamp?.toDate().toISOString(),
        l.ip,
        l.path,
        l.allowed ? 'ALLOWED' : 'BLOCKED',
        `"${l.userAgent || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security_logs_${new Date().toISOString()}.csv`;
    a.click();
  };

  const blockedCount = logs.filter(l => !l.allowed).length;

  return (
    <div className="bg-white border border-zinc-100 rounded-[32px] shadow-sm overflow-hidden transition-all duration-500">
      <div className="p-6 border-b border-zinc-50 flex items-center justify-between bg-zinc-50/30">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl ${blockedCount > 0 ? 'bg-red-500/10 text-red-600' : 'bg-emerald-500/10 text-emerald-600'}`}>
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-zinc-900">AI Security Monitor</h3>
            <p className="text-xs text-zinc-500">
              {blockedCount > 0 ? `${blockedCount} unauthorized attempts blocked recently` : 'System secure. No unauthorized attempts detected.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={exportLogs}
            className="p-2 text-zinc-400 hover:text-zinc-600 transition-colors"
            title="Export Logs"
          >
            <Download className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-zinc-100 text-zinc-500 rounded-lg hover:bg-zinc-200 transition-all"
          >
            {isExpanded ? 'Collapse' : 'View Logs'}
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="relative">
          <Terminal className="absolute left-4 top-4 w-4 h-4 text-zinc-400" />
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask the AI Security Bot about recent activity (e.g., 'Any suspicious IPs?')"
            className="w-full bg-zinc-50 border border-zinc-100 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-all text-sm min-h-[100px] resize-none"
          />
          <button
            onClick={askBot}
            disabled={loading || !question.trim()}
            className="absolute right-4 bottom-4 px-6 py-2 bg-zinc-900 text-white text-xs font-bold rounded-xl hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? 'Analyzing...' : 'Run Analysis'}
          </button>
        </div>

        {answer && (
          <div className="p-5 bg-zinc-900 text-zinc-100 rounded-2xl text-sm leading-relaxed border border-zinc-800 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2 mb-3 text-red-400 font-bold text-xs uppercase tracking-widest">
              <AlertTriangle className="w-3 h-3" /> AI Security Insight
            </div>
            {answer}
          </div>
        )}

        {isExpanded && (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Live Security Feed</h4>
              <span className="text-[10px] text-zinc-300 italic">Showing last 100 events</span>
            </div>
            <div 
              ref={scrollRef}
              className="h-80 overflow-y-auto space-y-2 pr-2 custom-scrollbar"
            >
              {logs.map(log => (
                <div 
                  key={log.id} 
                  className={`flex items-center justify-between p-3 rounded-xl border text-[11px] ${
                    log.allowed 
                      ? 'bg-emerald-50/30 border-emerald-100/50 text-emerald-700' 
                      : 'bg-red-50/30 border-red-100/50 text-red-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {log.allowed ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    <div>
                      <span className="font-bold">{log.ip}</span>
                      <span className="mx-2 opacity-30">|</span>
                      <span className="opacity-70">{log.path}</span>
                    </div>
                  </div>
                  <div className="text-[10px] opacity-50 font-mono">
                    {log.timestamp?.toDate().toLocaleTimeString()}
                  </div>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-center py-10 text-zinc-400 italic text-sm">
                  No security logs recorded yet.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
