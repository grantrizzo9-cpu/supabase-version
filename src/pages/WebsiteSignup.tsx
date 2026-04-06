import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Loader2, AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { THEMES } from '../constants/themes';

export default function WebsiteSignup() {
  const { userId, siteId } = useParams<{ userId: string; siteId: string }>();
  const [websiteData, setWebsiteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const fetchWebsite = async () => {
      console.log("WebsiteSignup: fetchWebsite called with", { userId, siteId });
      if (!userId || !siteId) {
        setError("Invalid URL parameters.");
        setLoading(false);
        return;
      }

      try {
        const docRef = doc(db, 'users', userId, 'websites', siteId);
        console.log("WebsiteSignup: fetching doc at", docRef.path);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          console.log("WebsiteSignup: website found", data);
          setWebsiteData(data);
        } else {
          console.log("WebsiteSignup: website not found");
          setError("Website not found.");
        }
      } catch (err: any) {
        console.error("Error fetching website:", err);
        setError("An error occurred while loading the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchWebsite();
  }, [userId, siteId]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || submitting) return;

    setSubmitting(true);
    try {
      // Capture affiliateRef from localStorage
      const affiliateRef = localStorage.getItem('affiliateRef');
      
      await addDoc(collection(db, 'leads'), {
        email,
        name,
        username,
        websiteId: siteId,
        ownerId: userId,
        affiliateLink: websiteData?.affiliateLink || '#',
        affiliateRef: affiliateRef || null, // Save the captured ref
        source: window.location.href,
        createdAt: serverTimestamp()
      });
      setSubmitted(true);
    } catch (err) {
      console.error("Error submitting lead:", err);
      alert("Failed to sign up. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin mb-4" />
        <p className="text-zinc-500 font-medium">Loading...</p>
      </div>
    );
  }

  if (error || !websiteData) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6 border border-zinc-100">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">Unavailable</h1>
          <p className="text-zinc-500">{error}</p>
        </div>
      </div>
    );
  }

  // Parse content to get theme
  let content: any = {};
  try {
    const parsed = JSON.parse(websiteData.contentJson || '{}');
    content = parsed.website || parsed.data || parsed.content || parsed;
  } catch (e) {}

  const baseTheme = THEMES.find(t => t.id === websiteData.themeId) || THEMES[0];
  const theme = {
    primary: content.design?.colors?.primary || baseTheme.primary,
    secondary: content.design?.colors?.background || baseTheme.bg,
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: theme.secondary }}>
      <div className="bg-white p-10 rounded-3xl shadow-2xl max-w-md w-full space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-zinc-900">Join {websiteData.domainName || 'Our Community'}</h1>
          <p className="text-zinc-500">Sign up to get started.</p>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-4 bg-green-50 rounded-3xl border border-green-100">
            <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto" />
            <h4 className="text-2xl font-bold text-green-900">Success!</h4>
            <p className="text-green-700">Thank you for signing up.</p>
            <Link to="/dashboard" className="block w-full py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700">
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSignup}>
            <div>
              <label className="block text-sm font-bold mb-2">First Name</label>
              <input 
                type="text" 
                placeholder="Your Name" 
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={submitting}
                className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors" 
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">Username</label>
              <input 
                type="text" 
                placeholder="Your Username" 
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={submitting}
                className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors" 
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">Email Address</label>
              <input 
                type="email" 
                placeholder="you@example.com" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-red-500 transition-colors" 
              />
            </div>
            <button 
              type="submit"
              disabled={submitting}
              className="w-full py-4 text-white font-bold rounded-xl hover:opacity-90 transition-all flex items-center justify-center gap-2"
              style={{ backgroundColor: theme.primary }}
            >
              {submitting ? 'Signing up...' : <>Sign Up Now <Send className="w-5 h-5" /></>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
