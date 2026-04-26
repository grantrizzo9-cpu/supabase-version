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
  Bot,
  Sparkles,
  Share2
} from 'lucide-react';
import BlogGenerator from './tools/BlogGenerator';
import SocialPostGenerator from './tools/SocialPostGenerator';
import KeywordResearch from './tools/KeywordResearch';
import AdGenerator from './tools/AdGenerator';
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
import { PLAN_QUOTAS, getBasePlan } from '../../constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function AIContent() {
  const location = useLocation();
  const { userPlan, isAdmin } = useOutletContext<{ userPlan: string | null, isAdmin: boolean }>();

  const tools = [
    { name: 'My Projects', path: '/dashboard/ai-content/projects', icon: FolderOpen, desc: 'Manage your generated content.', minPlan: 'Starter' },
    { name: 'Rizzos AI Website Generator', path: '/dashboard/ai-content/engine', icon: Cpu, desc: 'High-performance AI processing unit.', minPlan: 'Pro' },
    { name: 'Rizzos Ghostwriter', path: '/dashboard/ai-content/code', icon: Code, desc: 'Full AI-powered IDE for your projects.', minPlan: 'Pro' },
    { name: 'Gemini Console', path: '/dashboard/ai-content/console', icon: Bot, desc: 'Direct Gemini interaction.', minPlan: 'Pro' },
    { name: 'Blog Generator', path: '/dashboard/ai-content/blog', icon: FileText, desc: 'Create SEO-optimized articles.', minPlan: 'Starter' },
    { name: 'Social Post Generator', path: '/dashboard/ai-content/social', icon: Share2, desc: 'Generate high-converting social media posts.', minPlan: 'Starter' },
    { name: 'Keyword Research', path: '/dashboard/ai-content/keywords', icon: Search, desc: 'Analyze competition and intent.', minPlan: 'Starter' },
    { name: 'Ad Generator', path: '/dashboard/ai-content/ads', icon: Layout, desc: 'Generate high-converting ad copy.', minPlan: 'Starter' },
    { name: 'Website Builder', path: '/dashboard/ai-content/website', icon: Globe, desc: '1-click affiliate sites.', minPlan: 'Free' },
    { name: 'Email Generator', path: '/dashboard/ai-content/email', icon: Mail, desc: 'Generate high-converting emails.', minPlan: 'Starter' },
    { name: 'Nano Banana 2', path: '/dashboard/ai-content/image', icon: ImageIcon, desc: 'Create or edit images.', minPlan: 'Pro' },
    { name: 'Speech Generator', path: '/dashboard/ai-content/speech', icon: Mic, desc: 'Convert text to speech.', minPlan: 'Pro' },
    { name: 'Rizzos Solitaire', path: '/dashboard/ai-content/solitaire', icon: Gamepad2, desc: 'A simple classic for your downtime.', minPlan: 'Starter' },
    { name: 'Export Project', path: '/dashboard/ai-content/export', icon: Download, desc: 'Download the entire source code.', minPlan: 'Pro' },
  ];

  const isRoot = location.pathname === '/dashboard/ai-content' || location.pathname === '/dashboard/ai-content/';
  const planLevel = userPlan ? PLAN_QUOTAS[getBasePlan(userPlan)].level : 0;
  const isUpgraded = isAdmin || planLevel >= 3; // Pro level is 3

  return (
    <div className="flex h-full bg-white text-zinc-900">
      {/* Tool Sidebar */}
      <div className="w-64 border-r border-zinc-200 bg-zinc-50 flex flex-col">
        <div className="p-6 border-b border-zinc-200">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-900">AI Tools</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const toolPlanLevel = PLAN_QUOTAS[tool.minPlan as keyof typeof PLAN_QUOTAS].level;
            const isAccessible = isAdmin || planLevel >= toolPlanLevel;
            
            return (
              <Link
                key={tool.name}
                to={isAccessible ? tool.path : '#'}
                onClick={(e) => {
                  if (!isAccessible) {
                    e.preventDefault();
                    alert(`This tool requires the ${tool.minPlan} plan or higher.`);
                  }
                }}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                  location.pathname === tool.path
                    ? "bg-red-50 text-red-600"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                  !isAccessible && "opacity-50 cursor-not-allowed"
                )}
              >
                <Icon className="w-4 h-4" />
                {tool.name}
                {!isAccessible && <Lock className="w-3 h-3 ml-auto" />}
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
                Rizzos AI Content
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
            <Route path="social" element={<SocialPostGenerator />} />
            <Route path="keywords" element={<KeywordResearch />} />
            <Route path="ads" element={<AdGenerator />} />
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
