import { Link } from 'react-router-dom';
import { Calendar, User, ArrowRight, Tag, ArrowLeft } from 'lucide-react';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { blogPosts } from '../data/blogPosts';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

export default function Blog() {
  const homeLink = useAffiliateLink('/');
  // Instead, let's just get the active ref once
  const { search } = window.location;
  const urlRef = new URLSearchParams(search).get('ref');
  let localRef = null;
  try {
    localRef = localStorage.getItem('affiliateRef');
  } catch (e) {
    console.warn('LocalStorage access denied in Blog:', e);
  }
  const activeRef = urlRef || localRef;

  const getLink = (path: string) => {
    if (!activeRef) return path;
    const separator = path.includes('?') ? '&' : '?';
    return `${path}${separator}ref=${activeRef}`;
  };

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <SEO 
        title="Blog - Affiliate Marketing Insights & Strategies"
        description="Stay updated with the latest affiliate marketing strategies, AI content tips, and platform updates from the Rizzosai team. Build your digital empire with our expert insights."
        keywords="affiliate marketing blog, AI marketing tips, SEO strategies, Rizzosai updates, digital marketing guides"
      />
      <div className="max-w-7xl mx-auto">
        <div className="mb-12">
          <Link to={getLink('/')} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors mb-8">
            <ArrowLeft className="w-5 h-5" /> Back to Home
          </Link>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Latest from the <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Rizzo AI Blog.</span>
          </h1>
          <p className="text-xl text-zinc-500 max-w-2xl">
            Insights, strategies, and updates to help you build your affiliate empire.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {blogPosts.map((post) => (
            <Link to={getLink(`/blog/${post.id}`)} key={post.id} className="group cursor-pointer">
              <article>
                <div className="aspect-[4/3] rounded-3xl overflow-hidden mb-8 border border-zinc-100">
                  <img 
                    src={post.image} 
                    alt={post.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    <span className="flex items-center gap-1.5"><Calendar className="w-3 h-3" /> {post.date}</span>
                    <span className="flex items-center gap-1.5"><User className="w-3 h-3" /> {post.author}</span>
                    <span className="flex items-center gap-1.5 px-2 py-0.5 bg-zinc-100 rounded-full text-zinc-600">
                      <Tag className="w-3 h-3" /> {post.category}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold group-hover:text-red-600 transition-colors leading-tight text-zinc-900">
                    {post.title}
                  </h3>
                  <p className="text-zinc-500 leading-relaxed line-clamp-2">
                    {post.excerpt}
                  </p>
                  <div className="pt-4 flex items-center gap-2 text-red-600 font-bold group-hover:gap-4 transition-all">
                    Read More <ArrowRight className="w-5 h-5" />
                  </div>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}
