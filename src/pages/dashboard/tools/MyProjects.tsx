import { useState, useEffect } from 'react';
import { auth, db } from '../../../firebase';
import { collection, query, getDocs, where, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { FolderOpen, FileText, Search, Plus, Loader2, X, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { handleFirestoreError, OperationType } from '../../../utils/firestoreErrorHandler';

export default function MyProjects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const fetchProjects = async () => {
    if (!auth.currentUser?.uid) return;
    const q = query(collection(db, 'users', auth.currentUser.uid, 'contentProjects'), where('uid', '==', auth.currentUser.uid));
    const snapshot = await getDocs(q);
    setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const [editingProject, setEditingProject] = useState<any | null>(null);
  const [editProjectName, setEditProjectName] = useState('');

  const handleCreateProject = async () => {
    const name = newProjectName.trim() || 'Untitled Project';
    if (!auth.currentUser?.uid) return;
    setSaving(true);
    try {
      const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'contentProjects'), {
        uid: auth.currentUser.uid,
        name: name,
        createdAt: serverTimestamp()
      });
      setProjects([...projects, { id: docRef.id, name: name }]);
      setNewProjectName('');
      setIsCreating(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleEditProject = async () => {
    if (!editingProject || !editProjectName.trim()) return;
    setSaving(true);
    try {
      const { updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'users', auth.currentUser.uid, 'contentProjects', editingProject.id), {
        name: editProjectName.trim()
      });
      setProjects(projects.map(p => p.id === editingProject.id ? { ...p, name: editProjectName.trim() } : p));
      setEditingProject(null);
      setEditProjectName('');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'contentProjects', projectId));
      setProjects(projects.filter(p => p.id !== projectId));
    } catch (err) {
      console.error('Delete project error:', err);
      handleFirestoreError(err, OperationType.DELETE, `users/${auth.currentUser.uid}/contentProjects/${projectId}`);
    }
  };

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-900">Recent Projects</h2>
        <button 
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-900"
        >
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div 
              key={project.id} 
              className="p-6 rounded-2xl bg-zinc-50 border border-zinc-100 hover:border-zinc-200 transition-all group relative"
            >
              <div 
                onClick={() => navigate(`/dashboard/ai-studio/project/${project.id}`)}
                className="cursor-pointer"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 rounded-xl bg-white text-zinc-400 group-hover:text-red-600 transition-colors border border-zinc-100">
                    <FolderOpen className="w-6 h-6" />
                  </div>
                </div>
                <h3 className="font-bold mb-1 text-zinc-900">{project.name}</h3>
                <p className="text-xs text-zinc-500">Created recently</p>
              </div>
              <div className="absolute top-4 right-4 flex gap-2">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingProject(project);
                    setEditProjectName(project.name);
                  }}
                  className="p-2 text-zinc-400 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                </button>
                <button 
                  onClick={(e) => handleDeleteProject(e, project.id)}
                  className="p-2 text-zinc-400 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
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

      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-zinc-900">New Project</h3>
              <button onClick={() => setIsCreating(false)} className="p-2 text-zinc-400 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <input
                type="text"
                placeholder="Project Name (e.g., Untitled Project)"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:border-red-500"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={handleCreateProject}
                  disabled={saving}
                  className="flex-1 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 disabled:opacity-50 flex justify-center items-center"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Project'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-zinc-900">Edit Project</h3>
              <button onClick={() => setEditingProject(null)} className="p-2 text-zinc-400 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <input
                type="text"
                placeholder="Project Name"
                value={editProjectName}
                onChange={(e) => setEditProjectName(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:border-red-500"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={handleEditProject}
                  disabled={saving || !editProjectName.trim()}
                  className="flex-1 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 disabled:opacity-50 flex justify-center items-center"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
