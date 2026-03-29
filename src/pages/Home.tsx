import React from 'react';
import { Box, Layers, Zap, ArrowRight, Github } from 'lucide-react';

// --- Sub-Components ---

const Navbar = () => (
  <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
    <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
      <Box className="text-blue-600" />
      <span>SimpleStack</span>
    </div>
    <div className="hidden md:flex gap-6 text-sm font-medium text-gray-600">
      <a href="#features" className="hover:text-blue-600 transition">Features</a>
      <a href="#about" className="hover:text-blue-600 transition">About</a>
    </div>
    <button className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-800 transition">
      Get Started
    </button>
  </nav>
);

const FeatureCard = ({ icon: Icon, title, description }: { icon: any, title: string, description: string }) => (
  <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
    <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-4">
      <Icon size={20} />
    </div>
    <h3 className="font-bold text-lg mb-2">{title}</h3>
    <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
  </div>
);

// --- Main Page ---

export default function Home() {
  return (
    <div className="min-h-screen font-sans selection:bg-blue-100">
      <Navbar />

      {/* Hero Section */}
      <section className="px-6 py-20 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6">
          Build your next idea <span className="text-blue-600">faster.</span>
        </h1>
        <p className="text-lg text-gray-600 mb-10 max-w-2xl mx-auto">
          A minimal, high-performance starter template for React developers who value 
          simplicity and clean code.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button className="bg-blue-600 text-white px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-200">
            Get Started Free <ArrowRight size={18} />
          </button>
          <button className="bg-white border border-gray-200 px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-50 transition">
            <Github size={18} /> View on GitHub
          </button>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-6 py-20 max-w-6xl mx-auto">
        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard 
            icon={Zap}
            title="Blazing Fast"
            description="Optimized for performance with Vite and modern React patterns."
          />
          <FeatureCard 
            icon={Layers}
            title="Clean Architecture"
            description="Organized code structure that scales with your growing application."
          />
          <FeatureCard 
            icon={Box}
            title="Ready to Deploy"
            description="Pre-configured build scripts for instant deployment to any cloud provider."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 font-bold text-gray-400">
            <Box size={18} />
            <span>SimpleStack</span>
          </div>
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} SimpleStack. Built with React & Tailwind.
          </p>
          <div className="flex gap-6 text-gray-400 text-sm font-medium">
            <a href="#" className="hover:text-gray-900 transition">Twitter</a>
            <a href="#" className="hover:text-gray-900 transition">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
