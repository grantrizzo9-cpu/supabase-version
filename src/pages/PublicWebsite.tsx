import React, { useState, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import WebsiteRenderer from '../components/WebsiteRenderer';
import { Loader2, AlertCircle } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

export default function PublicWebsite({ forcedUserId, forcedSiteId }: { forcedUserId?: string; forcedSiteId?: string }) {
  const params = useParams<{ userId: string; siteId: string }>();
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref');
  const userId = forcedUserId || params.userId;
  const siteId = forcedSiteId || params.siteId;
  const [websiteData, setWebsiteData] = useState<any>(null);
  const [username, setUsername] = useState<string>('');
  const [referrer, setReferrer] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWebsite = async () => {
      console.log("PublicWebsite: fetchWebsite called with", { userId, siteId });
      if (!userId || !siteId) {
        setError("Invalid URL parameters.");
        setLoading(false);
        return;
      }

      const path = `users/${userId}/websites/${siteId}`;
      try {
        const docRef = doc(db, 'users', userId, 'websites', siteId);
        console.log("PublicWebsite: fetching doc at", docRef.path);
        const docSnap = await getDoc(docRef);
        
        const userDocRef = doc(db, 'users', userId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          setUsername(userData.username || '');
          setReferrer(userData.referrer || '');
        }

        if (docSnap.exists()) {
          const data = docSnap.data();
          console.log("PublicWebsite: website found", data);
          if (data.status !== 'Live') {
            setError("This website is not currently published.");
          } else {
            setWebsiteData(data);
          }
        } else {
          console.log("PublicWebsite: website not found");
          setError("Website not found.");
        }
      } catch (err: any) {
        if (err.code === 'permission-denied') {
          handleFirestoreError(err, OperationType.GET, path);
        }
        console.error("Error fetching website:", err);
        setError("An error occurred while loading the website.");
      } finally {
        setLoading(false);
      }
    };

    fetchWebsite();
  }, [userId, siteId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin mb-4" />
        <p className="text-zinc-500 font-medium">Loading website...</p>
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
          <h1 className="text-2xl font-bold text-zinc-900">Website Unavailable</h1>
          <p className="text-zinc-500">{error || "An unknown error occurred while loading the website."}</p>
          <div className="pt-4">
            <Link to="/" className="inline-block px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-colors">
              Go to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <WebsiteRenderer 
        contentJson={websiteData.contentJson || '{}'} 
        affiliateLink={websiteData.affiliateLink || '#'} 
        themeId={websiteData.themeId}
        websiteId={siteId}
        ownerId={userId}
        domainName={websiteData.domainName}
        username={username}
        referrer={ref || referrer}
      />
    </div>
  );
}
