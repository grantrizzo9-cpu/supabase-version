import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { auth, db } from '../../../firebase';
import { collection, doc, getDoc, getDocs, query, orderBy } from 'firebase/firestore';
import { ArrowLeft, FileText, Video, Search, Megaphone, Globe, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<any>(null);
  const [contents, setContents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContent, setSelectedContent] = useState<any>(null);

  useEffect(() => {
    const fetchProjectAndContents = async () => {
      if (!id || !auth.currentUser) return;
      
      try {
        const projectDoc = await getDoc(doc(db, 'users', auth.currentUser.uid, 'contentProjects', id));
        if (projectDoc.exists() && projectDoc.data().uid === auth.currentUser.uid) {
          setProject({ id: projectDoc.id, ...projectDoc.data() });
          
          const contentsQuery = query(
            collection(db, 'users', auth.currentUser.uid, 'contentProjects', id, 'generatedContents'),
            orderBy('createdAt', 'desc')
          );
          const contentsSnapshot = await getDocs(contentsQuery);
          setContents(contentsSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        } else {
          navigate('/dashboard/ai-studio');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProjectAndContents();
  }, [id, navigate]);

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;
  if (!project) return null;

  const getIconForType = (type: string) => {
    switch (type) {
      case 'Blog': return <FileText className="w-5 h-5 text-blue-500" />;
      case 'Keyword': return <Search className="w-5 h-5 text-emerald-500" />;
      case 'Ad': return <Megaphone className="w-5 h-5 text-yellow-500" />;
      case 'VideoScript': return <Video className="w-5 h-5 text-purple-500" />;
      case 'Website': return <Globe className="w-5 h-5 text-indigo-500" />;
      default: return <FileText className="w-5 h-5 text-zinc-500" />;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/dashboard/ai-studio')}
          className="p-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-bold text-zinc-900">{project.name}</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-4">
          <h3 className="font-bold text-zinc-900">Contents</h3>
          {contents.length > 0 ? (
            <div className="space-y-2">
              {contents.map((content) => (
                <button
                  key={content.id}
                  onClick={() => setSelectedContent(content)}
                  className={`w-full flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${
                    selectedContent?.id === content.id 
                      ? 'bg-red-50 border-red-200' 
                      : 'bg-white border-zinc-100 hover:border-zinc-200'
                  }`}
                >
                  <div className="p-2 bg-white rounded-lg shadow-sm border border-zinc-100">
                    {getIconForType(content.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-zinc-900 truncate">{content.title}</p>
                    <p className="text-xs text-zinc-500">{content.type}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
              <p className="text-sm text-zinc-500">No contents saved in this project yet.</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          {selectedContent ? (
            <div className="bg-white border border-zinc-100 rounded-2xl p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-6 border-b border-zinc-100">
                {getIconForType(selectedContent.type)}
                <div>
                  <h3 className="text-xl font-bold text-zinc-900">{selectedContent.title}</h3>
                  <p className="text-sm text-zinc-500">{selectedContent.type}</p>
                </div>
              </div>
              
              <div className="prose max-w-none text-zinc-900">
                {selectedContent.type === 'Keyword' ? (
                  <pre className="bg-zinc-50 p-4 rounded-xl overflow-x-auto text-sm">
                    {selectedContent.content}
                  </pre>
                ) : (
                  <ReactMarkdown>{selectedContent.content}</ReactMarkdown>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex items-center justify-center bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
              <p className="text-zinc-500">Select an item to view its contents</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
