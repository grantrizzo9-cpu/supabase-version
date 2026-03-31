export const COMPANY_NAME = 'Rizzosai';
export const SITE_URL = 'https://rizzosai.com';
export const BASE_URL = SITE_URL;
export const SUPPORT_EMAIL = 'support@rizzosai.com';
export const ADMIN_EMAIL = 'rentapog@gmail.com';
export const LEGAL_COMPANY_NAME = 'Rizzosai Infrastructure LLC'; // Or your legal entity name

export const PLAN_QUOTAS = {
  Free: { websites: 1, blogs: 2, keywords: 5, ads: 5, videos: 1 },
  Starter: { websites: 1, blogs: 5, keywords: 10, ads: 10, videos: 2 },
  Pro: { websites: 5, blogs: 50, keywords: 100, ads: 100, videos: 20 },
  Diamond: { websites: 999, blogs: 9999, keywords: 9999, ads: 9999, videos: 9999 },
};

export type PlanType = keyof typeof PLAN_QUOTAS;
