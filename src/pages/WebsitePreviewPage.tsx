import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import WebsiteRenderer from '../components/WebsiteRenderer';
import { ArrowLeft, Loader2, Globe, Download } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { exportWebsiteToZip } from '../utils/exportWebsite';

export default function WebsitePreviewPage() {
  const { userId, websiteId } = useParams<{ userId: string; websiteId: string }>();
  const [websiteData, setWebsiteData] = useState<any>(null);
  const [username, setUsername] = useState<string>('');
  const [referrer, setReferrer] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchWebsite = async () => {
      if (!userId || !websiteId) return;
      const path = `users/${userId}/websites/${websiteId}`;
      try {
        const docRef = doc(db, 'users', userId, 'websites', websiteId);
        const docSnap = await getDoc(docRef);
        
        const userDocRef = doc(db, 'users', userId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          setUsername(userData.username || '');
          setReferrer(userData.referrer || '');
        }
        
        if (docSnap.exists()) {
          setWebsiteData(docSnap.data());
        } else {
          setError('Website not found.');
        }
      } catch (err: any) {
        if (err.code === 'permission-denied') {
          handleFirestoreError(err, OperationType.GET, path);
        }
        console.error(err);
        setError('Failed to load website preview.');
      } finally {
        setLoading(false);
      }
    };

    fetchWebsite();
  }, [userId, websiteId]);

  const handleDownload = async () => {
    if (!websiteData) return;
    setDownloading(true);
    try {
      await exportWebsiteToZip(websiteData);
    } catch (err) {
      console.error("Failed to download website:", err);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-zinc-50">
        <Loader2 className="w-12 h-12 animate-spin text-red-600" />
      </div>
    );
  }

  if (error || !websiteData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-zinc-50 space-y-4">
        <Globe className="w-16 h-16 text-zinc-300" />
        <h2 className="text-2xl font-bold text-zinc-900">Oops!</h2>
        <p className="text-zinc-500">{error || 'Website not found.'}</p>
        <Link to="/dashboard/my-websites" className="px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-colors">
          Go Back
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col">
      {/* Preview Header */}
      <div className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-4">
          <Link to="/dashboard/my-websites" className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-500">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-bold text-zinc-900">{websiteData.niche} Preview</h1>
            <p className="text-xs text-zinc-500">
              {websiteData.customDomain ? `https://${websiteData.customDomain}` : `https://${websiteId}.staging.rizzosai.com`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-bold rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download ZIP
          </button>
          <div className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold uppercase tracking-wider rounded-full">
            {websiteData.status || 'Live'}
          </div>
        </div>
      </div>

      {/* Preview Content */}
      <div className="flex-1 overflow-y-auto">
        <WebsiteRenderer 
          contentJson={websiteData.contentJson || '{}'} 
          affiliateLink={websiteData.affiliateLink || '#'} 
          themeId={websiteData.themeId}
          websiteId={websiteId}
          ownerId={userId}
          domainName={websiteData.domainName}
          username={username}
          referrer={referrer}
        />
      </div>
    </div>
  );
}
