import { Routes, Route, Link, useLocation } from 'react-router-dom';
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
  ChevronRight
} from 'lucide-react';
import BlogGenerator from './tools/BlogGenerator';
import KeywordResearch from './tools/KeywordResearch';
import AdStudio from './tools/AdStudio';
import VideoStudio from './tools/VideoStudio';
import WebsiteBuilder from './tools/WebsiteBuilder';
import MyProjects from './tools/MyProjects';
import ProjectDetail from './tools/ProjectDetail';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function AIStudio() {
  const location = useLocation();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!auth.currentUser?.uid) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setUserData(userDoc.data());
      setLoading(false);
    };
    fetchUserData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-white text-zinc-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  const tools = [
    { name: 'My Projects', path: '/dashboard/ai-studio/projects', icon: FolderOpen, desc: 'Manage your generated content.' },
    { name: 'Blog Generator', path: '/dashboard/ai-studio/blog', icon: FileText, desc: 'Create SEO-optimized articles.' },
    { name: 'Keyword Research', path: '/dashboard/ai-studio/keywords', icon: Search, desc: 'Analyze competition and intent.' },
    { name: 'Ad Studio', path: '/dashboard/ai-studio/ads', icon: Layout, desc: 'Generate high-converting ad copy.' },
    { name: 'Video Studio', path: '/dashboard/ai-studio/video', icon: Video, desc: 'Scripts and short video clips.' },
    { name: 'Website Builder', path: '/dashboard/ai-studio/website', icon: Globe, desc: '1-click affiliate sites.' },
  ];

  const isRoot = location.pathname === '/dashboard/ai-studio' || location.pathname === '/dashboard/ai-studio/';
  const isProjectDetail = location.pathname.includes('/project/');

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
          AI Content Studio
        </h1>
        <p className="text-zinc-500">The ultimate toolkit for content creation and marketing.</p>
      </section>

      {isRoot ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.name}
                to={tool.path}
                className="p-6 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/50 transition-all group shadow-sm hover:shadow-md"
              >
                <div className="w-12 h-12 bg-zinc-50 rounded-2xl flex items-center justify-center mb-6 text-zinc-400 group-hover:text-red-600 transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2 flex items-center justify-between text-zinc-900">
                  {tool.name}
                  <ChevronRight className="w-4 h-4 text-zinc-300 group-hover:translate-x-1 transition-transform" />
                </h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{tool.desc}</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm">
          <Routes>
            <Route path="blog" element={<BlogGenerator />} />
            <Route path="keywords" element={<KeywordResearch />} />
            <Route path="ads" element={<AdStudio />} />
            <Route path="video" element={<VideoStudio />} />
            <Route path="website" element={<WebsiteBuilder />} />
            <Route path="project/:id" element={<ProjectDetail />} />
            <Route path="projects" element={<MyProjects />} />
          </Routes>
        </div>
      )}
    </div>
  );
}
