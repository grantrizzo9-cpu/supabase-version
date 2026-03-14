import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { collection, query, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { Globe, Plus, ExternalLink, Trash2, Layout } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MyWebsites() {
  const [websites, setWebsites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWebsites = async () => {
      if (!auth.currentUser) return;
      const q = query(collection(db, 'users', auth.currentUser.uid, 'websites'));
      const snapshot = await getDocs(q);
      setWebsites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    };
    fetchWebsites();
  }, []);

  const handleDelete = async (id: string) => {
    if (!auth.currentUser || !window.confirm('Are you sure you want to delete this website?')) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'websites', id));
      setWebsites(websites.filter(w => w.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="animate-pulse h-64 bg-zinc-100 rounded-3xl" />;

  return (
    <div className="space-y-10">
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            My Websites
          </h1>
          <p className="text-zinc-500">Manage and deploy your AI-generated affiliate sites.</p>
        </div>
        <Link 
          to="/dashboard/ai-studio/website"
          className="flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
        >
          <Plus className="w-5 h-5" /> Build New Site
        </Link>
      </section>

      {websites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {websites.map((site) => (
            <div key={site.id} className="group p-6 rounded-3xl bg-white border border-zinc-100 hover:border-red-500/30 transition-all shadow-sm">
              <div className="aspect-video bg-zinc-50 rounded-2xl mb-6 flex items-center justify-center text-zinc-200 group-hover:text-red-500/20 transition-colors">
                <Layout className="w-12 h-12" />
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold truncate text-zinc-900">{site.niche}</h3>
                  <span className={cn(
                    "px-2 py-1 rounded-md text-[10px] font-bold border uppercase tracking-tighter",
                    site.status === 'Live' ? "bg-red-500/10 text-red-600 border-red-500/20" : "bg-zinc-100 text-zinc-500 border-zinc-200"
                  )}>
                    {site.status}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">Created on {site.createdAt ? format(site.createdAt.toDate(), 'MMM d, yyyy') : 'N/A'}</p>
                
                <div className="flex items-center gap-2 pt-4">
                  <a 
                    href={site.customDomain ? `https://${site.customDomain}` : `https://${site.id}.staging.rizzoai.com`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-zinc-50 text-zinc-900 text-sm font-bold rounded-lg hover:bg-zinc-100 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" /> Preview
                  </a>
                  <button 
                    onClick={() => handleDelete(site.id)}
                    className="p-2 bg-zinc-50 text-zinc-400 hover:text-red-600 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-20 text-center space-y-6 bg-zinc-50 border border-zinc-100 rounded-3xl">
          <Globe className="w-16 h-16 text-zinc-200 mx-auto" />
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-zinc-900">No websites yet</h3>
            <p className="text-zinc-500 max-w-sm mx-auto">Use our 1-click builder to launch your first affiliate website in seconds.</p>
          </div>
          <Link 
            to="/dashboard/ai-studio/website"
            className="inline-flex items-center gap-2 px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
          >
            Launch Builder
          </Link>
        </div>
      )}
    </div>
  );
}
