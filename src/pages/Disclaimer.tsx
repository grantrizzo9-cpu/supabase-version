import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

export default function Disclaimer() {
  const homeLink = useAffiliateLink('/');

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <SEO 
        title="Earnings Disclaimer - Rizzosai"
        description="Read our earnings disclaimer. Rizzosai provides tools and infrastructure but does not guarantee financial success. Results depend on individual effort and market conditions."
        keywords="earnings disclaimer, income disclaimer, Rizzosai legal, affiliate marketing risk"
      />
      <div className="max-w-3xl mx-auto mb-12">
        <Link to={homeLink} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
          <ArrowLeft className="w-5 h-5" /> Back to Home
        </Link>
      </div>
      <div className="max-w-3xl mx-auto prose">
        <h1 className="text-4xl font-bold mb-8 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Earnings Disclaimer</h1>
        <p className="text-zinc-500">Last updated: March 13, 2026</p>
        
        <section className="mt-12 space-y-6">
          <p className="text-zinc-500">
            Rizzo AI is a software-as-a-service (SaaS) platform providing web hosting and AI-powered content generation tools. We do not guarantee any specific income, profit, or success from using our tools or participating in our affiliate program.
          </p>
          <p className="text-zinc-500">
            Any earnings or income statements, or earnings or income examples, are only estimates of what we think you could earn. There is no assurance you'll do as well. If you rely upon our figures, you must accept the risk of not doing as well.
          </p>
          <p className="text-zinc-900 font-bold">
            Rizzo AI is NOT a "get rich quick" scheme, a business opportunity, or a "money loop."
          </p>
          <p className="text-zinc-500">
            Success in affiliate marketing requires significant effort, skill, and persistence. Our tools are designed to assist you in your business, but they are not a substitute for hard work and marketing expertise. Our affiliate program is a legitimate performance-based marketing system. Commissions are paid only on valid, successful sales of our software subscriptions.
          </p>
        </section>
      </div>
      <Footer />
    </div>
  );
}
