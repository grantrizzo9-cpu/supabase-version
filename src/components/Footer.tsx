import { Link } from 'react-router-dom';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

export default function Footer() {
  const authLink = useAffiliateLink('/auth');
  const pricingLink = useAffiliateLink('/pricing');
  const blogLink = useAffiliateLink('/blog');
  const affiliatesLink = useAffiliateLink('/affiliates');
  const termsLink = useAffiliateLink('/terms');
  const privacyLink = useAffiliateLink('/privacy');
  const disclaimerLink = useAffiliateLink('/disclaimer');
  const homeLink = useAffiliateLink('/');
  const contactLink = useAffiliateLink('/contact');
  const faqLink = useAffiliateLink('/#faq');

  return (
    <footer className="py-20 px-6 border-t border-zinc-100 bg-white">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-12">
        <div className="col-span-2 md:col-span-1">
          <Link to={homeLink} className="text-xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600 mb-6 block">
            Rizzosai
          </Link>
          <p className="text-zinc-500 text-sm">The infrastructure for affiliate empires.</p>
        </div>
        <div>
          <h4 className="font-bold mb-6">Platform</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to={pricingLink} className="hover:text-red-600 transition-colors">Pricing</Link></li>
            <li><Link to={blogLink} className="hover:text-red-600 transition-colors">Blog</Link></li>
            <li><Link to={authLink} className="hover:text-red-600 transition-colors">Sign Up</Link></li>
            <li><Link to={faqLink} className="hover:text-red-600 transition-colors">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6">Company</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to={affiliatesLink} className="hover:text-red-600 transition-colors">Affiliate Program</Link></li>
            <li><Link to={contactLink} className="hover:text-red-600 transition-colors">Contact Us</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6">Legal</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to={termsLink} className="hover:text-red-600 transition-colors">Terms & Conditions</Link></li>
            <li><Link to={privacyLink} className="hover:text-red-600 transition-colors">Privacy Policy</Link></li>
            <li><Link to={disclaimerLink} className="hover:text-red-600 transition-colors">Earnings Disclaimer</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-zinc-100">
        <div className="text-center space-y-6">
          <p className="text-zinc-500 text-sm max-w-2xl mx-auto leading-relaxed">
            Rizzosai is a software-as-a-service (SaaS) platform providing infrastructure for affiliate marketers. We do not guarantee income or financial success. Results depend on individual effort, skill, and market conditions.
          </p>
          <p className="text-zinc-400 text-xs">
            © 2026 rizzosai.com. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
