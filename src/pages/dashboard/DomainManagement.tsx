import { Globe, ExternalLink, Info, CheckCircle2, ArrowRight, Settings } from 'lucide-react';

export default function DomainManagement() {
  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Domain Management</h1>
        <p className="text-zinc-500">Connect your custom domains to your Rizzo AI websites.</p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Register Domain */}
        <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
          <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-600">
            <Globe className="w-6 h-6" />
          </div>
          <h3 className="text-2xl font-bold text-zinc-900">1. Register a Domain</h3>
          <p className="text-zinc-500 leading-relaxed">
            We use a "Bring Your Own Domain" model. We recommend purchasing your domains through our preferred partner, Namecheap, for the best compatibility and pricing.
          </p>
          <a 
            href="https://www.namecheap.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-500 transition-all group"
          >
            Register on Namecheap <ExternalLink className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </a>
        </div>

        {/* Connect Domain */}
        <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
          <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-600">
            <Settings className="w-6 h-6" />
          </div>
          <h3 className="text-2xl font-bold text-zinc-900">2. Connect Your Domain</h3>
          <p className="text-zinc-500 leading-relaxed">
            Once you have a domain, you need to point it to our hosting infrastructure. Add the following DNS records to your domain provider's dashboard.
          </p>
          
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-100 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-400 uppercase tracking-widest">
                <span>Type</span>
                <span>Host</span>
                <span>Value</span>
              </div>
              <div className="flex items-center justify-between font-mono text-sm">
                <span className="text-red-600">A</span>
                <span className="text-zinc-600">@</span>
                <span className="text-zinc-600">76.76.21.21</span>
              </div>
              <div className="flex items-center justify-between font-mono text-sm">
                <span className="text-red-600">TXT</span>
                <span className="text-zinc-600">_rizz_verify</span>
                <span className="text-zinc-600">rizz-ai-verification-code</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Domain Status */}
      <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
        <h3 className="text-xl font-bold mb-6 text-zinc-900">Connected Domains</h3>
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
          <Info className="w-12 h-12 text-zinc-100" />
          <p className="text-zinc-500">No custom domains connected yet. Follow the steps above to point your domain here.</p>
        </div>
      </div>
    </div>
  );
}
