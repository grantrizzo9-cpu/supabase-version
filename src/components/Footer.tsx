import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="py-20 px-6 border-t border-zinc-100 bg-white">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-12">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="text-xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600 mb-6 block">
            Rizzo AI
          </Link>
          <p className="text-zinc-500 text-sm">Built for the modern web.</p>
        </div>
        <div>
          <h4 className="font-bold mb-6">Platform</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to="/pricing" className="hover:text-red-600 transition-colors">Pricing</Link></li>
            <li><Link to="/blog" className="hover:text-red-600 transition-colors">Blog</Link></li>
            <li><Link to="/auth" className="hover:text-red-600 transition-colors">Sign Up</Link></li>
            <li><a href="/#faq" className="hover:text-red-600 transition-colors">FAQ</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6">Company</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to="/affiliates" className="hover:text-red-600 transition-colors">Affiliate Program</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6">Legal</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to="/terms" className="hover:text-red-600 transition-colors">Terms & Conditions</Link></li>
            <li><Link to="/privacy" className="hover:text-red-600 transition-colors">Privacy Policy</Link></li>
            <li><Link to="/disclaimer" className="hover:text-red-600 transition-colors">Earnings Disclaimer</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-zinc-100">
        <div className="text-center space-y-6">
          <p className="text-zinc-500 text-sm max-w-2xl mx-auto leading-relaxed">
            Rizzo AI is a software-as-a-service (SaaS) platform providing infrastructure for affiliate marketers. We do not guarantee income or financial success. Results depend on individual effort, skill, and market conditions.
          </p>
          <p className="text-zinc-400 text-xs">
            © 2026 rizzoai.com. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
