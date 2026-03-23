import { useParams, Link, Navigate } from 'react-router-dom';
import { Calendar, User, ArrowLeft, Tag } from 'lucide-react';
import { blogPosts } from '../data/blogPosts';
import Footer from '../components/Footer';
import { motion } from 'framer-motion';

export default function BlogPostDetail() {
  const { id } = useParams();
  const post = blogPosts.find(p => p.id === id);

  // Get active ref
  const { search } = window.location;
  const urlRef = new URLSearchParams(search).get('ref');
  let localRef = null;
  try {
    localRef = localStorage.getItem('affiliateRef');
  } catch (e) {
    console.warn('LocalStorage access denied in BlogPostDetail:', e);
  }
  const activeRef = urlRef || localRef;

  const getLink = (path: string) => {
    if (!activeRef) return path;
    const separator = path.includes('?') ? '&' : '?';
    return `${path}${separator}ref=${activeRef}`;
  };

  if (!post) {
    return <Navigate to={getLink('/blog')} />;
  }

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to={getLink('/')} className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            Rizzo AI
          </Link>
          <div className="flex items-center gap-8 text-sm font-medium text-zinc-500">
            <Link to={getLink('/blog')} className="hover:text-zinc-900 transition-colors flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" /> Back to Blog
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-20 px-6">
        <article className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Meta Data */}
            <div className="flex flex-wrap items-center gap-6 text-xs font-bold text-zinc-400 uppercase tracking-widest">
              <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {post.date}</span>
              <span className="flex items-center gap-1.5"><User className="w-4 h-4" /> {post.author}</span>
              <span className="flex items-center gap-1.5 px-3 py-1 bg-zinc-100 rounded-full text-zinc-600">
                <Tag className="w-3 h-3" /> {post.category}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight text-zinc-900">
              {post.title}
            </h1>

            {/* Featured Image */}
            <div className="aspect-video rounded-[40px] overflow-hidden border border-zinc-100 shadow-2xl">
              <img 
                src={post.image} 
                alt={post.title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Content */}
            <div className="prose prose-zinc prose-lg max-w-none">
              {post.content.split('\n').map((paragraph, index) => {
                const trimmed = paragraph.trim();
                if (!trimmed) return null;
                
                if (trimmed.startsWith('###')) {
                  return <h3 key={index} className="text-2xl font-bold mt-12 mb-6 text-zinc-900">{trimmed.replace('###', '').trim()}</h3>;
                }
                
                if (trimmed.startsWith('-')) {
                  return <li key={index} className="text-zinc-600 ml-6 mb-2">{trimmed.replace('-', '').trim()}</li>;
                }

                if (trimmed.match(/^\d\./)) {
                    return <li key={index} className="text-zinc-600 ml-6 mb-2">{trimmed}</li>;
                }

                return <p key={index} className="text-zinc-600 leading-relaxed mb-6">{trimmed}</p>;
              })}
            </div>

            <div className="pt-12 border-t border-zinc-100 flex justify-center">
              <Link to={getLink('/blog')} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
                <ArrowLeft className="w-5 h-5" /> Back to Blog
              </Link>
            </div>

            {/* Footer CTA */}
            <div className="mt-20 p-10 rounded-[40px] bg-gradient-to-br from-red-600 to-blue-600 text-white text-center">
              <h3 className="text-3xl font-bold mb-6">Ready to build your empire?</h3>
              <p className="text-white/80 mb-10 text-lg max-w-xl mx-auto">
                Join thousands of marketers who are using Rizzo AI to scale their affiliate businesses.
              </p>
              <Link to={getLink('/auth')} className="inline-flex items-center gap-2 px-8 py-4 bg-white text-zinc-900 font-bold rounded-2xl hover:bg-zinc-100 transition-all">
                Get Started Now
              </Link>
            </div>
          </motion.div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
