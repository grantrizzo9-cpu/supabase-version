import { Routes, Route, Link, useLocation, useOutletContext } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { 
  FileText, 
  Search, 
  Layout, 
  Video, 
  Globe, 
  FolderOpen,
  Code,
  ChevronRight,
  Mail,
  Image as ImageIcon,
  Mic,
  Cpu,
  Gamepad2,
  Download,
  Lock
} from 'lucide-react';
import BlogGenerator from './tools/BlogGenerator';
import KeywordResearch from './tools/KeywordResearch';
import AdStudio from './tools/AdStudio';
import VideoStudio from './tools/VideoStudio';
import WebsiteBuilder from './tools/WebsiteBuilder';
import EmailGenerator from './tools/EmailGenerator';
import ImageGenerator from './tools/ImageGenerator';
import SpeechGenerator from './tools/SpeechGenerator';
import MyProjects from './tools/MyProjects';
import ProjectDetail from './tools/ProjectDetail';
import CodeEditor from './tools/CodeEditor';
import AIEngine from './tools/AIEngine';
import Solitaire from './tools/Solitaire';
import ExportTool from './tools/ExportTool';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function AIStudio() {
  const location = useLocation();
  console.log('AIStudio component rendering', { location: location.pathname });
  const { userPlan, isAdmin } = useOutletContext<{ userPlan: string | null, isAdmin: boolean }>();
  const [loading, setLoading] = useState(false);

  const tools = [
    { name: 'My Projects', path: '/dashboard/ai-studio/projects', icon: FolderOpen, desc: 'Manage your generated content.' },
    { name: 'Rizzos AI Engine', path: '/dashboard/ai-studio/engine', icon: Cpu, desc: 'High-performance AI processing unit.' },
    { name: 'Rizzos Ghostwriter', path: '/dashboard/ai-studio/code', icon: Code, desc: 'Full AI-powered IDE for your projects.' },
    { name: 'Blog Generator', path: '/dashboard/ai-studio/blog', icon: FileText, desc: 'Create SEO-optimized articles.' },
    { name: 'Keyword Research', path: '/dashboard/ai-studio/keywords', icon: Search, desc: 'Analyze competition and intent.' },
    { name: 'Ad Studio', path: '/dashboard/ai-studio/ads', icon: Layout, desc: 'Generate high-converting ad copy.' },
    { name: 'Video Studio', path: '/dashboard/ai-studio/video', icon: Video, desc: 'Scripts and short video clips.' },
    { name: 'Website Builder', path: '/dashboard/ai-studio/website', icon: Globe, desc: '1-click affiliate sites.' },
    { name: 'Email Generator', path: '/dashboard/ai-studio/email', icon: Mail, desc: 'Generate high-converting emails.' },
    { name: 'Nano Banana 2', path: '/dashboard/ai-studio/image', icon: ImageIcon, desc: 'Create or edit images.' },
    { name: 'Speech Generator', path: '/dashboard/ai-studio/speech', icon: Mic, desc: 'Convert text to speech.' },
    { name: 'Rizzos Solitaire', path: '/dashboard/ai-studio/solitaire', icon: Gamepad2, desc: 'A simple classic for your downtime.' },
    { name: 'Export Project', path: '/dashboard/ai-studio/export', icon: Download, desc: 'Download the entire source code.' },
  ];

  const isRoot = location.pathname === '/dashboard/ai-studio' || location.pathname === '/dashboard/ai-studio/';
  const isProjectDetail = location.pathname.includes('/project/');

  const isUpgraded = isAdmin || userPlan?.toLowerCase() === 'pro' || userPlan?.toLowerCase() === 'diamond' || userPlan?.toLowerCase() === 'professional ai website builder';

  return (
    <div className="min-h-full bg-white text-zinc-900">
      {isRoot && (
        <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-12">
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight text-zinc-900">
                AI Content <span className="text-red-600">Studio</span>
              </h1>
              <p className="text-zinc-500 text-lg max-w-2xl">
                A professional suite of AI-powered tools for modern content creators and marketers.
              </p>
            </div>
            <div className="flex items-center gap-3 px-4 py-2 bg-zinc-100 rounded-full border border-zinc-200 backdrop-blur-sm">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Engine Optimized</span>
            </div>
          </section>

          {!isUpgraded ? (
            <div className="relative overflow-hidden p-10 rounded-[2rem] bg-zinc-50 border border-zinc-200 text-center space-y-6">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-blue-600 to-red-600" />
              <div className="w-16 h-16 bg-red-600/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-3xl font-bold text-zinc-900">Unlock Full Potential</h2>
              <p className="text-zinc-500 max-w-md mx-auto">
                Upgrade to a Pro or Diamond plan to access our full suite of professional AI tools and start creating at scale.
              </p>
              <Link to="/pricing" className="inline-flex items-center px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-900/20 active:scale-95">
                View Plans & Pricing
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.name}
                    to={tool.path}
                    className="group relative p-8 rounded-[2rem] bg-white border border-zinc-200 hover:border-red-500/50 transition-all shadow-sm hover:shadow-2xl hover:shadow-red-900/10 overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ChevronRight className="w-5 h-5 text-red-500" />
                    </div>
                    <div className="w-14 h-14 bg-zinc-100 rounded-2xl flex items-center justify-center mb-8 text-zinc-500 group-hover:text-red-500 group-hover:bg-red-500/10 transition-all duration-500">
                      <Icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold mb-3 text-zinc-900 group-hover:text-red-500 transition-colors">
                      {tool.name}
                    </h3>
                    <p className="text-zinc-500 text-sm leading-relaxed group-hover:text-zinc-600 transition-colors">
                      {tool.desc}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!isRoot && (
        <div className="h-full">
          <Routes>
            <Route path="blog" element={<BlogGenerator />} />
            <Route path="keywords" element={<KeywordResearch />} />
            <Route path="ads" element={<AdStudio />} />
            <Route path="video" element={<VideoStudio />} />
            <Route path="website" element={<WebsiteBuilder />} />
            <Route path="email" element={<EmailGenerator />} />
            <Route path="image" element={<ImageGenerator />} />
            <Route path="speech" element={<SpeechGenerator />} />
            <Route path="code" element={<CodeEditor />} />
            <Route path="engine" element={<AIEngine />} />
            <Route path="solitaire" element={<Solitaire />} />
            <Route path="export" element={<ExportTool />} />
            <Route path="project/:id" element={<ProjectDetail />} />
            <Route path="projects" element={<MyProjects />} />
          </Routes>
        </div>
      )}
    </div>
  );
}
