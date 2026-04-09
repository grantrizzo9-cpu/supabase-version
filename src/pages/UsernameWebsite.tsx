import React, { useState, useEffect } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import PublicWebsite from './PublicWebsite';
import { Loader2 } from 'lucide-react';

export default function UsernameWebsite() {
  const { username } = useParams<{ username: string }>();
  const [userId, setUserId] = useState<string | null>(null);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // List of reserved routes that should not be treated as usernames
  const reservedRoutes = [
    'pricing', 'blog', 'terms', 'privacy', 'disclaimer', 
    'affiliates', 'auth', 'dashboard', 'admin', 'preview', 
    'site', 'signup', 'api', 'settings', 'leads', 'referrals',
    'guides', 'domains', 'ai-studio', 'projects', 'keywords',
    'ads', 'video', 'website', 'email', 'image', 'speech', 'code',
    'payment', 'onboarding', 'crypto-guide', 'contact'
  ];

  useEffect(() => {
    // Set referral cookie/localStorage if someone visits via username
    if (username && !reservedRoutes.includes(username.toLowerCase())) {
      try {
        localStorage.setItem('affiliateRef', username.toLowerCase());
        console.log('Referral tracked via username:', username.toLowerCase());
      } catch (e) {
        console.warn('Failed to set affiliateRef in localStorage:', e);
      }
    }

    const resolveUsername = async () => {
      console.log('UsernameWebsite: resolving', username);
      if (!username) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const lowerUsername = username.toLowerCase();
      console.log('UsernameWebsite: lowerUsername', lowerUsername);

      if (reservedRoutes.includes(lowerUsername)) {
        console.log('UsernameWebsite: reserved route');
        setNotFound(true);
        setLoading(false);
        return;
      }

      try {
        // 1. Check if username exists in usernames collection
        const usernameRef = doc(db, 'usernames', lowerUsername);
        const usernameSnap = await getDoc(usernameRef);
        console.log('UsernameWebsite: usernameSnap exists', usernameSnap.exists());

        if (usernameSnap.exists()) {
          const uid = usernameSnap.data().uid;
          setUserId(uid);
          console.log('UsernameWebsite: userId found', uid);

          // 2. Find the most recent "Live" website for this user
          const websitesRef = collection(db, 'users', uid, 'websites');
          const q = query(
            websitesRef, 
            where('status', '==', 'Live'),
            orderBy('createdAt', 'desc'),
            limit(1)
          );
          
          const websiteSnap = await getDocs(q);
          console.log('UsernameWebsite: websiteSnap empty', websiteSnap.empty);
          
          if (!websiteSnap.empty) {
            setSiteId(websiteSnap.docs[0].id);
            console.log('UsernameWebsite: siteId found', websiteSnap.docs[0].id);
          } else {
            // User has no live websites
            setNotFound(true);
          }
        } else {
          // Username not found
          setNotFound(true);
        }
      } catch (error) {
        console.error("Error resolving username:", error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    resolveUsername();
  }, [username]);

  if (loading) {
    // If it's a reserved route, don't show the loading state here
    // App.tsx should have handled it, but just in case
    if (username && reservedRoutes.includes(username.toLowerCase())) {
      console.log('UsernameWebsite: Reserved route detected during loading, returning null');
      return null;
    }
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin mb-4" />
        <p className="text-zinc-500 font-medium">Loading...</p>
      </div>
    );
  }

  if (notFound || !userId || !siteId) {
    return <Navigate to="/" replace />;
  }

  return <PublicWebsite forcedUserId={userId} forcedSiteId={siteId} />;
}
