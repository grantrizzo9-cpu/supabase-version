import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageSquare, Send, CheckCircle2, ArrowLeft } from 'lucide-react';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Contact() {
  const homeLink = useAffiliateLink('/');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'General Inquiry',
    message: ''
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setStatus('success');
        setFormData({ name: '', email: '', subject: 'General Inquiry', message: '' });
      } else {
        setStatus('error');
      }
    } catch (err) {
      console.error('Contact form error:', err);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <SEO 
        title="Contact Us - Support & Inquiries"
        description="Have questions about Rizzosai? Contact our support team for help with infrastructure, affiliate program inquiries, or technical support."
        keywords="contact Rizzosai, support, affiliate help, technical inquiry"
      />
      <nav className="py-6 px-8 border-b border-zinc-100">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Link to={homeLink} className="text-2xl font-black tracking-tighter flex items-center gap-2">
            <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center text-white text-xl italic">R</div>
            RIZZOSAI
          </Link>
          <Link to={homeLink} className="text-sm font-bold text-zinc-500 hover:text-zinc-900 flex items-center gap-2 transition-colors">
            <ArrowLeft size={16} /> Back to Home
          </Link>
        </div>
      </nav>

      <main className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
            {/* Left Side: Info */}
            <div className="space-y-12">
              <div>
                <h1 className="text-5xl font-bold tracking-tight mb-6">Get in <span className="text-red-600">Touch.</span></h1>
                <p className="text-xl text-zinc-500 font-light leading-relaxed">
                  Have questions about our infrastructure, affiliate program, or custom solutions? Our team is here to help you scale.
                </p>
              </div>

              <div className="space-y-8">
                <div className="flex gap-6">
                  <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-red-600 shrink-0">
                    <Mail size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">Email Support</h3>
                    <p className="text-zinc-500">support@rizzosai.com</p>
                    <p className="text-xs text-zinc-400 mt-1">Average response time: 2-4 hours</p>
                  </div>
                </div>

                <div className="flex gap-6">
                  <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shrink-0">
                    <MessageSquare size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">Live Chat</h3>
                    <p className="text-zinc-500">Available for Diamond members</p>
                    <p className="text-xs text-zinc-400 mt-1">Mon-Fri, 9am - 6pm EST</p>
                  </div>
                </div>
              </div>

              <div className="p-8 rounded-3xl bg-zinc-50 border border-zinc-100">
                <h4 className="font-bold mb-4 uppercase text-xs tracking-widest text-zinc-400">Business Address</h4>
                <p className="text-zinc-600 font-medium">
                  Rizzosai<br />
                  456 Harbour Street, Level 10<br />
                  Sydney, NSW 2000
                </p>
              </div>
            </div>

            {/* Right Side: Form */}
            <div className="bg-white p-8 md:p-12 rounded-[40px] border border-zinc-100 shadow-2xl shadow-zinc-200/50">
              {status === 'success' ? (
                <div className="text-center py-12 space-y-6 animate-in fade-in zoom-in duration-500">
                  <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 size={40} />
                  </div>
                  <h2 className="text-3xl font-bold">Message Sent!</h2>
                  <p className="text-zinc-500">Thank you for reaching out. We've received your inquiry and will get back to you shortly.</p>
                  <button 
                    onClick={() => setStatus('idle')}
                    className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Full Name</label>
                    <input
                      required
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="John Doe"
                      className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:border-red-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Email Address</label>
                    <input
                      required
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="john@example.com"
                      className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:border-red-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Subject</label>
                    <select
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:border-red-500 transition-colors appearance-none"
                    >
                      <option>General Inquiry</option>
                      <option>Affiliate Program</option>
                      <option>Technical Support</option>
                      <option>Billing Question</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Message</label>
                    <textarea
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="How can we help you?"
                      className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:border-red-500 transition-colors resize-none"
                    />
                  </div>

                  <button
                    disabled={status === 'loading'}
                    type="submit"
                    className="w-full py-5 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-xl shadow-red-200 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {status === 'loading' ? 'Sending...' : (
                      <>
                        Send Message <Send size={18} />
                      </>
                    )}
                  </button>

                  {status === 'error' && (
                    <p className="text-center text-red-600 text-sm font-bold">Something went wrong. Please try again.</p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
