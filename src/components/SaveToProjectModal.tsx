import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { X, FolderPlus, Loader2, CheckCircle2 } from 'lucide-react';

interface SaveToProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentData: {
    type: string;
    title: string;
    content: string;
    metadata?: any;
  };
}

export default function SaveToProjectModal({ isOpen, onClose, contentData }: SaveToProjectModalProps) {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchProjects();
    }
  }, [isOpen]);

  const fetchProjects = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'users', auth.currentUser.uid, 'contentProjects'), where('uid', '==', auth.currentUser.uid));
      const snapshot = await getDocs(q);
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim() || !auth.currentUser) return;
    setSaving(true);
    try {
      const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'contentProjects'), {
        uid: auth.currentUser.uid,
        name: newProjectName.trim(),
        createdAt: serverTimestamp()
      });
      setProjects([...projects, { id: docRef.id, name: newProjectName.trim() }]);
      setNewProjectName('');
      setIsCreatingNew(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveToProject = async (projectId: string) => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'contentProjects', projectId, 'generatedContents'), {
        ...contentData,
        createdAt: serverTimestamp()
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-zinc-900">Save to Project</h3>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
          {success ? (
            <div className="flex flex-col items-center justify-center py-8 text-emerald-600 space-y-4">
              <CheckCircle2 className="w-16 h-16" />
              <p className="font-bold text-lg">Saved Successfully!</p>
            </div>
          ) : (
            <>
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.map(project => (
                    <button
                      key={project.id}
                      onClick={() => handleSaveToProject(project.id)}
                      disabled={saving}
                      className="w-full flex items-center justify-between p-4 rounded-xl border border-zinc-200 hover:border-red-500 hover:bg-red-50/50 transition-all text-left disabled:opacity-50"
                    >
                      <span className="font-bold text-zinc-900">{project.name}</span>
                      {saving && <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />}
                    </button>
                  ))}

                  {projects.length === 0 && !isCreatingNew && (
                    <p className="text-center text-zinc-500 py-4 text-sm">No projects found. Create one to save your content.</p>
                  )}
                </div>
              )}

              {isCreatingNew ? (
                <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3 mt-4">
                  <input
                    type="text"
                    placeholder="Project Name"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-red-500"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleCreateProject}
                      disabled={saving || !newProjectName.trim()}
                      className="flex-1 py-2 bg-zinc-900 text-white text-sm font-bold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                    >
                      {saving ? 'Creating...' : 'Create'}
                    </button>
                    <button
                      onClick={() => setIsCreatingNew(false)}
                      className="px-4 py-2 text-sm font-bold text-zinc-600 hover:text-zinc-900"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setIsCreatingNew(true)}
                  className="w-full flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-zinc-300 text-zinc-500 hover:text-zinc-900 hover:border-zinc-400 transition-all mt-4"
                >
                  <FolderPlus className="w-5 h-5" />
                  <span className="font-bold text-sm">Create New Project</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
