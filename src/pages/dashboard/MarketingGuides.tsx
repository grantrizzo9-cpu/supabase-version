import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Lock, ChevronRight, ArrowLeft, Target, Search, PenTool, Smartphone, Mail, DollarSign, MousePointerClick, UserCircle, Image as ImageIcon, TrendingUp, ShieldCheck, Zap } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Markdown from 'react-markdown';
import { guidesData } from '../../data/guidesData';

const iconMap: Record<string, any> = {
  Target,
  Search,
  PenTool,
  Smartphone,
  Mail,
  DollarSign,
  MousePointerClick,
  UserCircle,
  Image: ImageIcon,
  TrendingUp,
  ShieldCheck,
  Zap,
};

export default function MarketingGuides() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isPaid, setIsPaid] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedGuide, setSelectedGuide] = useState<string | null>(searchParams.get('id'));

  useEffect(() => {
    const checkAuth = async () => {
      if (!auth.currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setIsPaid(userDoc.data()?.isPaid || false);
      setLoading(false);
    };
    checkAuth();
  }, []);

  useEffect(() => {
    const id = searchParams.get('id');
    if (id) {
      setSelectedGuide(id);
    }
  }, [searchParams]);

  if (loading) return <div className="animate-pulse h-64 bg-zinc-50 rounded-3xl" />;

  const activeGuide = guidesData.find(g => g.id === selectedGuide);

  const handleSelectGuide = (id: string | null) => {
    setSelectedGuide(id);
    if (id) {
      setSearchParams({ id });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      {!selectedGuide && (
        <section>
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Strategy Center</h1>
          <p className="text-zinc-500 text-lg">Exclusive marketing guides and educational content for our premium members.</p>
        </section>
      )}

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
      ) : selectedGuide && activeGuide ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <button 
            onClick={() => handleSelectGuide(null)}
            className="mb-8 inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Guides
          </button>
          
          <div className="bg-white rounded-3xl p-8 lg:p-12 border border-zinc-200 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <span className="px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold uppercase tracking-widest">
                {activeGuide.category}
              </span>
              <span className="text-sm text-zinc-400 font-medium">{activeGuide.duration}</span>
            </div>
            
            <div className="prose prose-zinc prose-lg max-w-none prose-headings:font-bold prose-h1:text-4xl prose-h1:mb-8 prose-h2:text-2xl prose-h2:mt-12 prose-h2:mb-4 prose-a:text-blue-600 prose-li:marker:text-red-500">
              <Markdown>{activeGuide.content}</Markdown>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {guidesData.map((guide) => {
            const Icon = iconMap[guide.iconName];
            return (
              <div 
                key={guide.id} 
                onClick={() => handleSelectGuide(guide.id)}
                className="group p-8 rounded-3xl bg-white border border-zinc-200 shadow-sm hover:border-red-500/30 hover:shadow-md transition-all cursor-pointer flex flex-col h-full"
              >
                <div className="flex items-start justify-between mb-6">
                  <div className="p-4 rounded-2xl bg-red-50 text-red-600 group-hover:scale-110 transition-transform">
                    {Icon && <Icon className="w-7 h-7" />}
                  </div>
                  <span className="px-3 py-1 rounded-md bg-zinc-50 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                    {guide.category}
                  </span>
                </div>
                <h3 className="text-xl font-bold mb-3 group-hover:text-red-600 transition-colors text-zinc-900 leading-tight">
                  {guide.title}
                </h3>
                <div className="mt-auto pt-6 flex items-center justify-between text-sm text-zinc-500 font-medium">
                  <span>{guide.duration}</span>
                  <div className="flex items-center gap-1 text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    Read Guide <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
