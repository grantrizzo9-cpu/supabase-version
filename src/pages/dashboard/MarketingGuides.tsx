import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { BookOpen, Lock, ChevronRight, PlayCircle, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function MarketingGuides() {
  const [isPaid, setIsPaid] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (!auth.currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setIsPaid(userDoc.data()?.isPaid || false);
      setLoading(false);
    };
    checkAuth();
  }, []);

  const guides = [
    { title: 'The 2026 Affiliate Roadmap', type: 'E-Book', duration: '45 min read', category: 'Strategy' },
    { title: 'Mastering AI Content Workflows', type: 'Video', duration: '12 min', category: 'Technical' },
    { title: 'High-Ticket Affiliate Secrets', type: 'Case Study', duration: '20 min read', category: 'Advanced' },
    { title: 'Scaling to $10k/mo with Rizzo AI', type: 'Video', duration: '18 min', category: 'Growth' },
  ];

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Strategy Center</h1>
        <p className="text-zinc-500">Exclusive marketing guides and educational content for our premium members.</p>
      </section>

      {!isPaid ? (
        <div className="p-12 rounded-3xl bg-white border border-zinc-100 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto text-red-600">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-zinc-900">Premium Access Only</h3>
            <p className="text-zinc-500 max-w-md mx-auto">
              Our strategy guides are reserved for Pro and Diamond members. Upgrade your plan to unlock our full educational library.
            </p>
          </div>
          <Link 
            to="/pricing"
            className="inline-flex items-center gap-2 px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
          >
            Upgrade to Unlock
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {guides.map((guide) => (
            <div key={guide.title} className="group p-6 rounded-3xl bg-white border border-zinc-100 shadow-sm hover:border-red-500/30 transition-all cursor-pointer">
              <div className="flex items-start justify-between mb-6">
                <div className="p-3 rounded-2xl bg-zinc-50 text-zinc-400 group-hover:text-red-600 transition-colors">
                  {guide.type === 'Video' ? <PlayCircle className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                </div>
                <span className="px-2 py-1 rounded-md bg-zinc-50 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {guide.category}
                </span>
              </div>
              <h3 className="text-lg font-bold mb-2 group-hover:text-red-600 transition-colors text-zinc-900">{guide.title}</h3>
              <div className="flex items-center justify-between text-sm text-zinc-500">
                <span>{guide.duration}</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
