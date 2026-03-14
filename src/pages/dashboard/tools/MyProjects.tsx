import { useState, useEffect } from 'react';
import { auth, db } from '../../../firebase';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { FolderOpen, FileText, Search, Plus, MoreVertical } from 'lucide-react';

export default function MyProjects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      if (!auth.currentUser) return;
      const q = query(collection(db, 'contentProjects'), where('uid', '==', auth.currentUser.uid));
      const snapshot = await getDocs(q);
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    };
    fetchProjects();
  }, []);

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-900">Recent Projects</h2>
        <button className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900">
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div key={project.id} className="p-6 rounded-2xl bg-zinc-50 border border-zinc-100 hover:border-zinc-200 transition-all group cursor-pointer">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-white text-zinc-400 group-hover:text-red-600 transition-colors border border-zinc-100">
                  <FolderOpen className="w-6 h-6" />
                </div>
                <button className="p-1 text-zinc-400 hover:text-zinc-600">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
              <h3 className="font-bold mb-1 text-zinc-900">{project.name}</h3>
              <p className="text-xs text-zinc-500">0 items • Created recently</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-20 text-center space-y-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-3xl">
          <FolderOpen className="w-12 h-12 text-zinc-200 mx-auto" />
          <div className="space-y-1">
            <p className="font-bold text-zinc-400">No projects found</p>
            <p className="text-sm text-zinc-500">Create your first project to organize your AI content.</p>
          </div>
        </div>
      )}
    </div>
  );
}
