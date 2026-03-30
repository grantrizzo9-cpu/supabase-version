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
  Lock,
  Bot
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
import RizzosAIWebsiteGenerator from './tools/RizzosAIWebsiteGenerator';
import GeminiConsole from './tools/GeminiConsole';
import Solitaire from './tools/Solitaire';
import ExportTool from './tools/ExportTool';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function AIStudio() {
  const location = useLocation();
  const { userPlan, isAdmin } = useOutletContext<{ userPlan: string | null, isAdmin: boolean }>();

  const tools = [
    { name: 'My Projects', path: '/dashboard/ai-studio/projects', icon: FolderOpen, desc: 'Manage your generated content.' },
    { name: 'Rizzos AI Website Generator', path: '/dashboard/ai-studio/engine', icon: Cpu, desc: 'High-performance AI processing unit.' },
    { name: 'Rizzos Ghostwriter', path: '/dashboard/ai-studio/code', icon: Code, desc: 'Full AI-powered IDE for your projects.' },
    { name: 'Gemini Console', path: '/dashboard/ai-studio/console', icon: Bot, desc: 'Direct Gemini interaction.' },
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
  const isUpgraded = isAdmin || userPlan?.toLowerCase() === 'pro' || userPlan?.toLowerCase() === 'diamond' || userPlan?.toLowerCase() === 'professional ai website builder';

  return (
    <div className="flex h-full bg-white text-zinc-900">
      {/* Tool Sidebar */}
      <div className="w-64 border-r border-zinc-200 bg-zinc-50 flex flex-col">
        <div className="p-6 border-b border-zinc-200">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-900">Studio Tools</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.name}
                to={tool.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                  location.pathname === tool.path
                    ? "bg-red-50 text-red-600"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                )}
              >
                <Icon className="w-4 h-4" />
                {tool.name}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-10">
        {isRoot ? (
          <div className="max-w-4xl space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
                AI Content Studio
              </h1>
              <p className="text-zinc-500">
                Select a tool from the sidebar to begin processing.
              </p>
            </div>
            
            {!isUpgraded && (
              <div className="p-8 rounded-2xl bg-zinc-50 border border-zinc-200 text-center space-y-4">
                <Lock className="w-8 h-8 text-red-500 mx-auto" />
                <h2 className="text-xl font-bold">Unlock Full Potential</h2>
                <p className="text-zinc-500 max-w-sm mx-auto">
                  Upgrade to a Pro or Diamond plan to access our full suite of professional AI tools.
                </p>
                <Link to="/pricing" className="inline-block px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-all">
                  View Plans & Pricing
                </Link>
              </div>
            )}
          </div>
        ) : (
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
            <Route path="console" element={<GeminiConsole />} />
            <Route path="engine" element={<RizzosAIWebsiteGenerator />} />
            <Route path="solitaire" element={<Solitaire />} />
            <Route path="export" element={<ExportTool />} />
            <Route path="project/:id" element={<ProjectDetail />} />
            <Route path="projects" element={<MyProjects />} />
          </Routes>
        )}
      </div>
    </div>
  );
}
