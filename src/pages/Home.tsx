import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Zap, Layers, Shield, BarChart3, Headphones, ArrowRight, CheckCircle2, Star, ChevronDown, Download } from 'lucide-react';
import Footer from '../components/Footer';

const Navbar = () => (
  <nav className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
    <div className="flex items-center gap-2 font-bold text-xl tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
      <Box />
      <span>Rizzosai</span>
    </div>
    <div className="hidden md:flex gap-6 text-sm font-medium text-zinc-600">
      <a href="#features" className="hover:text-red-600 transition">Features</a>
      <a href="#faq" className="hover:text-red-600 transition">FAQ</a>
    </div>
    <Link to="/auth" className="bg-zinc-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-zinc-800 transition">
      Get Started
    </Link>
  </nav>
);

const FeatureCard = ({ icon: Icon, title, description }: { icon: any, title: string, description: string }) => (
  <div className="p-8 bg-zinc-50 rounded-3xl border border-zinc-100 hover:border-red-200 transition-colors">
    <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mb-6">
      <Icon size={24} />
    </div>
    <h3 className="font-bold text-xl mb-3">{title}</h3>
    <p className="text-zinc-600 leading-relaxed">{description}</p>
  </div>
);

export default function Home() {
  return (
    <div className="min-h-screen font-sans bg-white text-zinc-900">
      <Navbar />

      {/* Hero Section */}
      <section className="px-6 py-20 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter mb-6">
          Launch Your<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">AI-Powered Website Today</span>
        </h1>
        <p className="text-xl text-zinc-600 mb-10 max-w-2xl mx-auto">
          Get started with high-speed hosting and a suite of AI tools to build and grow your online presence.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link to="/auth" className="bg-red-600 text-white px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-700 transition shadow-lg shadow-red-200">
            Get Started <ArrowRight size={18} />
          </Link>
          <button className="bg-white border border-zinc-200 px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-zinc-50 transition">
            Learn More
          </button>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-6 py-20 bg-white max-w-7xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-16">Features to Power Your Success</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard icon={Zap} title="NVMe Edge Hosting" description="Deliver a blazing-fast user experience with our enterprise-grade NVMe storage." />
          <FeatureCard icon={Box} title="AI Content Studio" description="Generate SEO-optimized blogs, marketing ads, and entire websites with AI." />
          <FeatureCard icon={Layers} title="Automated Deployment" description="Launch in seconds with automated domain, DNS, and SSL configuration." />
          <FeatureCard icon={Shield} title="Managed Security" description="Proactive threat monitoring, free SSL, and automated backups." />
          <FeatureCard icon={BarChart3} title="Built to Scale" description="Infrastructure that handles growth from landing pages to high-traffic stores." />
          <FeatureCard icon={Headphones} title="24/7 Expert Support" description="Dedicated support team available for any technical questions." />
        </div>
      </section>

      {/* Free Gift Section */}
      <section className="px-6 py-20 bg-zinc-900 text-white">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-4xl font-bold mb-6">Build a High-Traffic Niche Site</h2>
            <p className="text-zinc-400 mb-8">Download our free guide, "The 5-Step Guide to Building a High-Traffic Niche Site," and learn the exact strategies to dominate your niche.</p>
            <ul className="space-y-4 mb-8">
              {['Find Profitable Niches', 'Automate Content Creation', 'Master SEO to Drive Traffic'].map(item => (
                <li key={item} className="flex items-center gap-3"><CheckCircle2 className="text-red-500" /> {item}</li>
              ))}
            </ul>
            <Link to="/auth" className="bg-red-600 text-white px-8 py-4 rounded-xl font-bold flex items-center gap-2 hover:bg-red-700 transition">
              Get The Free Guide <Download size={18} />
            </Link>
          </div>
          <div className="bg-zinc-800 p-8 rounded-3xl">
            <h3 className="text-2xl font-bold mb-4">Download Now</h3>
            <input type="text" placeholder="Your Name" className="w-full p-4 mb-4 rounded-xl bg-zinc-700 text-white" />
            <input type="email" placeholder="you@example.com" className="w-full p-4 mb-4 rounded-xl bg-zinc-700 text-white" />
            <Link to="/auth" className="w-full bg-white text-zinc-900 p-4 rounded-xl font-bold hover:bg-zinc-200 transition text-center block">Download Now</Link>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="px-6 py-20 max-w-7xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-16">How it Works</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { step: '1', title: 'Build Your Website', desc: 'Choose your plan and use our AI tools to instantly launch a professional, high-speed website.' },
            { step: '2', title: 'Experience the Value', desc: 'Use our platform\'s AI content studio and fast NVMe hosting to grow your presence.' },
            { step: '3', title: 'Grow Your Audience', desc: 'Leverage your high-performance site and AI tools to attract visitors and build a community.' },
          ].map(s => (
            <div key={s.step} className="text-center">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-6">{s.step}</div>
              <h3 className="text-xl font-bold mb-3">{s.title}</h3>
              <p className="text-zinc-600">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI Content Studio Section */}
      <section className="px-6 py-20 bg-zinc-50">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-4xl font-bold mb-6">Integrated AI Content Studio</h2>
            <p className="text-zinc-600 mb-8 leading-relaxed">Stop wrestling with content creation. Our built-in AI studio is your secret weapon. Generate high-quality blog posts, captivating ad copy, and even video scripts in minutes. Create entire niche websites with a few clicks.</p>
            <Link to="/auth" className="bg-zinc-900 text-white px-8 py-4 rounded-xl font-bold hover:bg-zinc-800 transition">Try Rizzos AI</Link>
          </div>
          <div className="bg-zinc-200 h-96 rounded-3xl flex items-center justify-center text-zinc-500">AI Studio Preview</div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="px-6 py-20 bg-white max-w-7xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-16">What Our Users Say</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { quote: "The speed increase was immediate and noticeable. Our Core Web Vitals scores went from red to green overnight. Incredible platform.", name: "Alex Johnson", title: "E-commerce Store Owner" },
            { quote: "The AI Content Studio is a game-changer. I can generate a week's worth of high-quality blog content in a single afternoon.", name: "Samantha Lee", title: "Content Creator" },
            { quote: "As a developer, I appreciate the clean infrastructure and automated deployments. I can launch client sites in minutes.", name: "David Chen", title: "Freelance Web Developer" },
          ].map((t, i) => (
            <div key={i} className="p-8 bg-zinc-50 rounded-3xl border border-zinc-100">
              <div className="flex text-red-500 mb-4"><Star size={20} fill="currentColor" /> <Star size={20} fill="currentColor" /> <Star size={20} fill="currentColor" /> <Star size={20} fill="currentColor" /> <Star size={20} fill="currentColor" /></div>
              <p className="text-zinc-600 mb-6 italic">"{t.quote}"</p>
              <div className="font-bold">{t.name}</div>
              <div className="text-sm text-zinc-500">{t.title}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="px-6 py-20 bg-zinc-50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {['What makes Rizzosai different?', 'Do I need to be a technical expert?', 'What is an AI Content Studio?', 'Can I move my existing website?'].map((q, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-zinc-100 flex justify-between items-center cursor-pointer hover:border-red-200 transition">
                <span className="font-bold">{q}</span>
                <ChevronDown className="text-zinc-400" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="px-6 py-20 text-center">
        <h2 className="text-4xl font-bold mb-6">Ready to Launch Your Next Big Idea?</h2>
        <p className="text-zinc-600 mb-10 max-w-xl mx-auto">Join the most valuable hosting platform in the industry and start your journey to building a powerful online presence.</p>
        <Link to="/auth" className="bg-red-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-red-700 transition">Get Started Now</Link>
      </section>

      {/* Final Download Section */}
      <section className="px-6 py-20 bg-zinc-100">
        <div className="max-w-3xl mx-auto bg-white p-12 rounded-3xl text-center border border-zinc-200">
          <h2 className="text-3xl font-bold mb-6">Get the Ultimate AI Affiliate Blueprint</h2>
          <p className="text-zinc-600 mb-8">Enter your email below to instantly download our exclusive guide on how to build a 6-figure affiliate business using AI and Rizzosai's high-performance infrastructure.</p>
          <div className="flex gap-4 max-w-md mx-auto">
            <input type="email" placeholder="Enter your email" className="flex-grow p-4 rounded-xl border border-zinc-200" />
            <Link to="/auth" className="bg-zinc-900 text-white px-6 py-4 rounded-xl font-bold hover:bg-zinc-800 transition">Download Guide</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
