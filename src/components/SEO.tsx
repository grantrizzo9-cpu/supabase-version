import React from 'react';
import { Helmet } from 'react-helmet-async';
import { COMPANY_NAME, SITE_URL } from '../constants';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogImage?: string;
  ogType?: string;
  twitterHandle?: string;
}

export default function SEO({
  title,
  description = "Rizzosai provides high-performance infrastructure and AI-powered tools for affiliate marketing. Build, scale, and automate your digital assets with ease.",
  keywords = "affiliate marketing, SaaS, AI content generator, high-performance hosting, NVMe hosting, digital asset automation",
  canonical,
  ogImage = `${SITE_URL}/og-image.png`,
  ogType = "website",
  twitterHandle = "@rizzosaiofficial"
}: SEOProps) {
  const fullTitle = title ? `${title} | ${COMPANY_NAME}` : `${COMPANY_NAME} | High-Performance Affiliate Infrastructure`;
  const url = canonical || SITE_URL;

  return (
    <Helmet>
      {/* Standard metadata */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <link rel="canonical" href={url} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:site" content={twitterHandle} />

      {/* Additional SEO tags */}
      <meta name="robots" content="index, follow" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta charSet="utf-8" />
    </Helmet>
  );
}
