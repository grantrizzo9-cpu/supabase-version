import React from 'react';
import { useParams } from 'react-router-dom';

export default function SearchConsole() {
  const { userId, websiteId } = useParams<{ userId: string; websiteId: string }>();
  const sitemapUrl = `${window.location.origin}/sitemap/${userId}/${websiteId}/sitemap.xml`;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Google Search Console</h1>
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">Sitemap</h2>
        <p className="mb-4">Your sitemap URL is:</p>
        <code className="bg-gray-100 p-2 rounded block mb-4">{sitemapUrl}</code>
        <a 
          href="https://search.google.com/search-console/sitemaps"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
        >
          Go to Google Search Console
        </a>
      </div>
    </div>
  );
}
