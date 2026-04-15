export const COMPANY_NAME = 'Rizzosai';
export const SITE_URL = 'rizzosai.com';
export const BASE_URL = SITE_URL;
export const SUPPORT_EMAIL = 'admin@rizzosai.com';
export const ADMIN_EMAIL = 'admin@rizzosai.com'; // Keeping for backwards compatibility
export const ADMIN_EMAILS = ['admin@rizzosai.com', 'rentapog@gmail.com'];
export const LEGAL_COMPANY_NAME = 'Rizzosai Infrastructure LLC'; // Or your legal entity name

export const PLAN_QUOTAS = {
  Free: { websites: 0, blogs: 0, keywords: 0, ads: 0, videos: 0, level: 0, price: 0, apiLimit: 0 },
  Starter: { websites: 1, blogs: 5, keywords: 10, ads: 10, videos: 2, level: 1, price: 5, apiLimit: 50 },
  Basic: { websites: 3, blogs: 15, keywords: 30, ads: 30, videos: 5, level: 2, price: 19, apiLimit: 200 },
  Pro: { websites: 25, blogs: 150, keywords: 300, ads: 300, videos: 50, level: 3, price: 99, apiLimit: 1000 },
  Diamond: { websites: 100, blogs: 500, keywords: 1000, ads: 1000, videos: 200, level: 4, price: 249, apiLimit: 5000 },
  Elite: { websites: 999, blogs: 9999, keywords: 9999, ads: 9999, videos: 9999, level: 5, price: 499, apiLimit: 99999 },
  Franchise: { websites: 9999, blogs: 99999, keywords: 99999, ads: 99999, videos: 99999, level: 6, price: 999, apiLimit: 999999 },
  Franchise2: { websites: 9999, blogs: 99999, keywords: 99999, ads: 99999, videos: 99999, level: 7, price: 1499, apiLimit: 999999 },
  Franchise3: { websites: 9999, blogs: 99999, keywords: 99999, ads: 99999, videos: 99999, level: 8, price: 1999, apiLimit: 999999 },
};

export type PlanType = keyof typeof PLAN_QUOTAS;

export function getBasePlan(planName: string | null): PlanType {
  if (!planName) return 'Free';
  const name = planName.toLowerCase();
  if (name.startsWith('starter')) return 'Starter';
  if (name.startsWith('basic')) return 'Basic';
  if (name.startsWith('pro')) return 'Pro';
  if (name.startsWith('diamond')) return 'Diamond';
  if (name.startsWith('elite')) return 'Elite';
  if (name.startsWith('franchise3') || name.includes('franchise 3')) return 'Franchise3';
  if (name.startsWith('franchise2') || name.includes('franchise 2')) return 'Franchise2';
  if (name.startsWith('franchise')) return 'Franchise';
  if (name === 'free') return 'Free';
  return 'Free'; // Default fallback
}
