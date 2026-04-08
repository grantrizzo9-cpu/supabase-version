export const COMPANY_NAME = 'Rizzosai';
export const SITE_URL = 'rizzosai.com';
export const BASE_URL = SITE_URL;
export const SUPPORT_EMAIL = 'support@rizzosai.com';
export const ADMIN_EMAIL = 'rentapog@gmail.com';
export const LEGAL_COMPANY_NAME = 'Rizzosai Infrastructure LLC'; // Or your legal entity name

export const PLAN_QUOTAS = {
  Free: { websites: 0, blogs: 0, keywords: 0, ads: 0, videos: 0, level: 0, price: 0 },
  Starter: { websites: 1, blogs: 5, keywords: 10, ads: 10, videos: 2, level: 1, price: 5 },
  Basic: { websites: 3, blogs: 15, keywords: 30, ads: 30, videos: 5, level: 2, price: 19 },
  Pro: { websites: 10, blogs: 50, keywords: 100, ads: 100, videos: 20, level: 3, price: 49 },
  Business: { websites: 25, blogs: 150, keywords: 300, ads: 300, videos: 50, level: 4, price: 99 },
  Diamond: { websites: 100, blogs: 500, keywords: 1000, ads: 1000, videos: 200, level: 5, price: 249 },
  Elite: { websites: 999, blogs: 9999, keywords: 9999, ads: 9999, videos: 9999, level: 6, price: 499 },
};

export type PlanType = keyof typeof PLAN_QUOTAS;
