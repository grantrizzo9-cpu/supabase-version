import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Server, 
  ShieldCheck, 
  Globe, 
  Zap, 
  Activity, 
  Database, 
  Cloud, 
  Lock, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ExternalLink,
  ArrowRight,
  Cpu,
  HardDrive,
  Network
} from 'lucide-react';
import { Link } from 'react-router-dom';
import HostingAssistant from '../../components/HostingAssistant';

interface HostingProps {
  user: User;
}

export default function Hosting({ user }: HostingProps) {
  const [deployments, setDeployments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [serverStatus, setServerStatus] = useState<'online' | 'maintenance' | 'offline'>('online');
  const [stats, setStats] = useState({
    uptime: '99.99%',
    latency: '45ms',
    activeConnections: 0,
    totalRequests: '1.2M'
  });
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  useEffect(() => {
    const fetchDeployments = async () => {
      if (!user) return;
      try {
        const mappingsRef = collection(db, 'domain_mappings');
        const q = query(mappingsRef, where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        const docs = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        // Filter out www duplicates for the summary
        const uniqueDeployments = docs.filter(d => !d.id.startsWith('www.'));
        setDeployments(uniqueDeployments);
        setStats(prev => ({ ...prev, activeConnections: uniqueDeployments.length }));
      } catch (error) {
        console.error('Error fetching deployments:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDeployments();
  }, [user]);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Header Section */}
      <section className="relative overflow-hidden rounded-3xl bg-zinc-900 text-white p-8 lg:p-12">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-l from-red-600/50 to-transparent" />
          <Server className="w-full h-full transform translate-x-1/4 translate-y-1/4 rotate-12" />
        </div>
        
        <div className="relative z-10 space-y-6 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-600/30 text-red-500 text-[10px] font-bold uppercase tracking-widest">
            <ShieldCheck className="w-3 h-3" /> Enterprise Infrastructure
          </div>
          <h1 className="text-3xl lg:text-5xl font-bold tracking-tight">
            Rizzo's AI <span className="text-red-600">Secure Hosting</span>
          </h1>
          <p className="text-zinc-400 text-lg leading-relaxed">
            Your websites are hosted on our private Google Cloud infrastructure. 
            Enjoy military-grade security, global speed optimization, and 100% managed deployments.
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link 
              to="/dashboard/domains"
              className="px-6 py-3 bg-white text-zinc-900 font-bold rounded-xl hover:bg-zinc-100 transition-all flex items-center gap-2"
            >
              Connect New Domain <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-3 px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm font-medium text-zinc-300">Global Network Online</span>
            </div>
          </div>
        </div>
      </section>

      {/* Infrastructure Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Network Uptime', value: stats.uptime, icon: Activity, color: 'text-green-500' },
          { label: 'Avg. Latency', value: stats.latency, icon: Zap, color: 'text-yellow-500' },
          { label: 'Active Sites', value: stats.activeConnections, icon: Globe, color: 'text-blue-500' },
          { label: 'Requests (24h)', value: stats.totalRequests, icon: Database, color: 'text-purple-500' }
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-zinc-100 p-6 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2 rounded-lg bg-zinc-50 ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Live</span>
            </div>
            <div className="text-2xl font-bold text-zinc-900">{stat.value}</div>
            <div className="text-xs text-zinc-500 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Active Deployments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-red-600" /> Active Deployments
            </h2>
            <span className="text-xs text-zinc-500">{deployments.length} Sites Live</span>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="h-24 bg-zinc-50 animate-pulse rounded-2xl border border-zinc-100" />
              ))}
            </div>
          ) : deployments.length > 0 ? (
            <div className="space-y-4">
              {deployments.map((deployment) => (
                <div key={deployment.id} className="group bg-white border border-zinc-100 p-6 rounded-2xl hover:border-red-500/30 transition-all shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-zinc-50 rounded-xl flex items-center justify-center text-zinc-400 group-hover:text-red-600 transition-colors">
                      <Globe className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-900">{deployment.domain}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-600 text-[10px] font-bold uppercase">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Secure
                        </span>
                        <span className="text-[10px] text-zinc-400">Deployed to us-west1</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <a 
                      href={`https://${deployment.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      <ExternalLink className="w-5 h-5" />
                    </a>
                    <Link 
                      to={`/dashboard/domains?domain=${deployment.domain}`}
                      className="px-4 py-2 bg-zinc-50 text-zinc-900 text-xs font-bold rounded-lg hover:bg-zinc-100 transition-colors"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-zinc-50 border border-dashed border-zinc-200 rounded-3xl space-y-4">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Server className="w-8 h-8 text-zinc-200" />
              </div>
              <div className="space-y-2">
                <h3 className="font-bold text-zinc-900">No active deployments</h3>
                <p className="text-sm text-zinc-500 max-w-xs mx-auto">Connect a domain to launch your first website on Rizzo's AI Hosting.</p>
              </div>
              <Link 
                to="/dashboard/domains"
                className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Server Details & Security */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-red-600" /> Security & Infrastructure
          </h2>
          
          <div className="bg-white border border-zinc-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">Compute Engine</p>
                    <p className="text-[10px] text-zinc-500">Google Cloud Run (Serverless)</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                    <Network className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">Global CDN</p>
                    <p className="text-[10px] text-zinc-500">Cloudflare Edge Network</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                    <HardDrive className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">Storage</p>
                    <p className="text-[10px] text-zinc-500">Firebase Firestore (NoSQL)</p>
                  </div>
                </div>
              </div>

              <div className="h-px bg-zinc-100" />

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Security Features</h4>
                {[
                  'Automatic SSL (HTTPS)',
                  'DDoS Protection',
                  'Web Application Firewall',
                  'Encrypted Data at Rest',
                  'Isolated Environments'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-zinc-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-zinc-900 p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <ShieldCheck className="w-6 h-6 text-red-600" />
                <h4 className="font-bold text-sm">Rizzo's AI Guarantee</h4>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Your data is never shared. We use isolated containers for every deployment, ensuring your affiliate assets remain private and secure.
              </p>
            </div>
          </div>

          <div className="bg-red-50 border border-red-100 p-6 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              <h4 className="font-bold text-sm">Need Help?</h4>
            </div>
            <p className="text-xs text-red-700/70 leading-relaxed">
              Having trouble with your domain or hosting? Our AI Assistant is ready to help you troubleshoot DNS issues.
            </p>
            <button 
              onClick={() => setIsAssistantOpen(true)}
              className="w-full py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors"
            >
              Open Hosting Assistant
            </button>
          </div>
        </div>
      </div>
      
      <HostingAssistant 
        isOpen={isAssistantOpen} 
        onClose={() => setIsAssistantOpen(false)} 
      />
    </div>
  );
}
