import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import PublicWebsite from '../pages/PublicWebsite';
import { Loader2 } from 'lucide-react';

interface CustomDomainRouterProps {
  children: React.ReactNode;
}

export default function CustomDomainRouter({ children }: CustomDomainRouterProps) {
  const [mapping, setMapping] = useState<{ userId: string; siteId: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCustomDomain, setIsCustomDomain] = useState(false);

  useEffect(() => {
    const checkDomain = async () => {
      const hostname = window.location.hostname;
      
      // Platform domains that should NOT trigger the custom domain renderer
      const platformDomains = [
        'localhost',
        '127.0.0.1',
        'rizzoai.vercel.app',
        'rizzosai.com', // Main platform domain
        'www.rizzosai.com'
      ];

      // If it's a platform domain or a Cloud Run preview URL, don't treat as custom
      if (
        platformDomains.includes(hostname) || 
        hostname.endsWith('.run.app') || 
        hostname.endsWith('.vercel.app')
      ) {
        setIsCustomDomain(false);
        setLoading(false);
        return;
      }

      try {
        // Try to find mapping for the current hostname
        // We check both the full hostname and the root domain (without www)
        const rootDomain = hostname.replace(/^www\./, '');
        
        // First check the exact hostname (could be a subdomain)
        let mappingRef = doc(db, 'domain_mappings', hostname);
        let mappingSnap = await getDoc(mappingRef);

        if (!mappingSnap.exists() && hostname !== rootDomain) {
          // If not found, check the root domain
          mappingRef = doc(db, 'domain_mappings', rootDomain);
          mappingSnap = await getDoc(mappingRef);
        }

        if (mappingSnap.exists()) {
          setMapping(mappingSnap.data() as { userId: string; siteId: string });
          setIsCustomDomain(true);
        } else {
          setIsCustomDomain(false);
        }
      } catch (error) {
        console.error('Error looking up domain mapping:', error);
        setIsCustomDomain(false);
      } finally {
        setLoading(false);
      }
    };

    checkDomain();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin mb-4" />
        <p className="text-zinc-500 font-medium text-sm tracking-widest uppercase">Initializing...</p>
      </div>
    );
  }

  if (isCustomDomain && mapping) {
    return <PublicWebsite forcedUserId={mapping.userId} forcedSiteId={mapping.siteId} />;
  }

  return <>{children}</>;
}
