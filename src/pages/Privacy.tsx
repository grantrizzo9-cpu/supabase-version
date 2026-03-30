import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { generateLegalContent } from '../utils/legalContent';
import Markdown from 'react-markdown';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

export default function Privacy() {
  const content = generateLegalContent('privacy', 'Rizzosai', 'https://rizzosai.com');
  const homeLink = useAffiliateLink('/');

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <SEO 
        title="Privacy Policy - Rizzosai"
        description="Learn how Rizzosai collects, uses, and protects your personal information. We are committed to maintaining your privacy and data security."
        keywords="privacy policy, data protection, Rizzosai privacy, user data"
      />
      <div className="max-w-3xl mx-auto mb-12">
        <Link to={homeLink} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
          <ArrowLeft className="w-5 h-5" /> Back to Home
        </Link>
      </div>
      <div className="max-w-3xl mx-auto prose prose-zinc">
        <Markdown>{content}</Markdown>
      </div>
      <Footer />
    </div>
  );
}
