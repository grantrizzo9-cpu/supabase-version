import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Monitor, 
  Download, 
  Share, 
  MoreVertical, 
  PlusSquare, 
  CheckCircle2, 
  Info,
  ArrowRight,
  ShieldCheck,
  Zap,
  Globe,
  ArrowLeft
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function AppDownload() {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    });

    window.addEventListener('appinstalled', () => {
      setIsInstallable(false);
      setDeferredPrompt(null);
    });
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-[2.5rem] bg-zinc-900 text-white p-10 lg:p-16">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
          <Smartphone className="w-full h-full transform translate-x-1/4 translate-y-1/4 rotate-12" />
        </div>
        
        <div className="relative z-10 max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-600/30 text-red-500 text-[10px] font-bold uppercase tracking-widest">
            <Zap className="w-3 h-3" /> Native Performance
          </div>
          <h1 className="text-4xl lg:text-6xl font-bold tracking-tight leading-tight">
            Take Rizzo's AI <br />
            <span className="text-red-600">Everywhere You Go.</span>
          </h1>
          <p className="text-zinc-400 text-lg leading-relaxed">
            Install Rizzo's AI as a mobile or desktop app. No app store required. 
            Enjoy faster loading, offline access, and a seamless native experience.
          </p>
          
          <div className="flex flex-wrap gap-4 pt-4">
            {isInstallable && (
              <button 
                onClick={handleInstallClick}
                className="px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all flex items-center gap-2 shadow-xl shadow-red-600/20"
              >
                <Download className="w-5 h-5" /> Install Now
              </button>
            )}
            <div className="flex items-center gap-3 px-4 py-4 bg-zinc-800/50 border border-zinc-700 rounded-2xl">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm font-medium text-zinc-300">PWA Technology Enabled</span>
            </div>
          </div>
        </div>
      </section>

      {/* Installation Guides */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* iOS */}
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white border border-zinc-100 rounded-[2rem] p-8 shadow-sm space-y-6"
        >
          <div className="w-14 h-14 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-900">
            <Smartphone className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-zinc-900">iOS (iPhone/iPad)</h3>
            <p className="text-sm text-zinc-500">Install via Safari in seconds.</p>
          </div>
          <ol className="space-y-4">
            {[
              { text: 'Open rizzosai.com in Safari', icon: Globe },
              { text: 'Tap the "Share" button at the bottom', icon: Share },
              { text: 'Scroll down and tap "Add to Home Screen"', icon: PlusSquare },
              { text: 'Tap "Add" in the top right corner', icon: CheckCircle2 }
            ].map((step, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-zinc-600">
                <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-400 shrink-0">
                  {i + 1}
                </div>
                <span className="flex-1">{step.text}</span>
                <step.icon className="w-4 h-4 text-zinc-300" />
              </li>
            ))}
          </ol>
        </motion.div>

        {/* Android */}
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white border border-zinc-100 rounded-[2rem] p-8 shadow-sm space-y-6"
        >
          <div className="w-14 h-14 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-900">
            <Smartphone className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-zinc-900">Android</h3>
            <p className="text-sm text-zinc-500">Install via Chrome or Edge.</p>
          </div>
          <ol className="space-y-4">
            {[
              { text: 'Open rizzosai.com in Chrome', icon: Globe },
              { text: 'Tap the three dots (⋮) in the corner', icon: MoreVertical },
              { text: 'Select "Install App" or "Add to Home"', icon: Download },
              { text: 'Confirm the installation', icon: CheckCircle2 }
            ].map((step, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-zinc-600">
                <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-400 shrink-0">
                  {i + 1}
                </div>
                <span className="flex-1">{step.text}</span>
                <step.icon className="w-4 h-4 text-zinc-300" />
              </li>
            ))}
          </ol>
        </motion.div>

        {/* Desktop */}
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white border border-zinc-100 rounded-[2rem] p-8 shadow-sm space-y-6"
        >
          <div className="w-14 h-14 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-900">
            <Monitor className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-zinc-900">Desktop (Mac/PC)</h3>
            <p className="text-sm text-zinc-500">Install as a standalone app.</p>
          </div>
          <ol className="space-y-4">
            {[
              { text: 'Open rizzosai.com in Chrome/Edge', icon: Globe },
              { text: 'Look for the "Install" icon in URL bar', icon: Download },
              { text: 'Or select "Install" from browser menu', icon: MoreVertical },
              { text: 'Launch from your dock or taskbar', icon: CheckCircle2 }
            ].map((step, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-zinc-600">
                <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-[10px] font-bold text-zinc-400 shrink-0">
                  {i + 1}
                </div>
                <span className="flex-1">{step.text}</span>
                <step.icon className="w-4 h-4 text-zinc-300" />
              </li>
            ))}
          </ol>
        </motion.div>
      </div>

      {/* Why Rizzo's AI App? */}
      <section className="bg-zinc-50 rounded-[2.5rem] p-10 lg:p-16 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl font-bold text-zinc-900">Why Install the App?</h2>
            <p className="text-zinc-600 leading-relaxed">
              Rizzo's AI uses Progressive Web App (PWA) technology. This means you get the best of both worlds: the power of the web with the convenience of a native app.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-6">
            {[
              { title: 'Instant Access', desc: 'Launch from your home screen with one tap.', icon: Zap },
              { title: 'Full Screen', desc: 'No browser bars. Just pure AI workspace.', icon: Monitor },
              { title: 'Secure', desc: 'Runs in a secure, isolated environment.', icon: ShieldCheck },
              { title: 'Always Sync', desc: 'Your data stays synced across all devices.', icon: Globe }
            ].map((feature, i) => (
              <div key={i} className="space-y-2">
                <div className="flex items-center gap-2 text-zinc-900 font-bold">
                  <feature.icon className="w-4 h-4 text-red-600" />
                  {feature.title}
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
        
        <div className="relative">
          <div className="absolute inset-0 bg-red-600/10 blur-3xl rounded-full" />
          <div className="relative bg-white border border-zinc-100 rounded-3xl p-8 shadow-2xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                <Info className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-zinc-900">Pro Tip</h4>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Once installed, you can pin Rizzo's AI to your taskbar or dock. This makes it feel like a native part of your operating system, allowing you to switch between tools faster than ever.
            </p>
            <div className="pt-4">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                Scan to Open on Mobile
              </div>
              <div className="mt-4 p-2 bg-zinc-50 border border-zinc-100 rounded-2xl inline-block">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin)}`} 
                  alt="Scan to open Rizzos AI" 
                  className="w-32 h-32"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
