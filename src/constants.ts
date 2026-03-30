export const COMPANY_NAME = 'Rizzosai';
export const SITE_URL = 'https://rizzosai.com';
export const BASE_URL = SITE_URL;
export const SUPPORT_EMAIL = 'support@rizzosai.com';
export const ADMIN_EMAIL = 'rentapog@gmail.com';
export const LEGAL_COMPANY_NAME = 'Rizzosai Infrastructure LLC'; // Or your legal entity name

export const PLAN_QUOTAS = {
  Free: { websites: 0 },
  Starter: { websites: 1 },
  Pro: { websites: 5 },
  Diamond: { websites: 999 },
};

export type PlanType = keyof typeof PLAN_QUOTAS;
