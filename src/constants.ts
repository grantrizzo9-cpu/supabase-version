export const BASE_URL = typeof window !== 'undefined' ? window.location.host : 'rizzosai-342562463719.us-west1.run.app';

export const PLAN_QUOTAS = {
  Free: {
    blogs: 0,
    keywords: 0,
    ads: 0,
    videos: 0,
    websites: 0,
  },
  Starter: {
    blogs: 100,
    keywords: 500,
    ads: 200,
    videos: 0, // No video access for Starter
    websites: 1,
  },
  Pro: {
    blogs: 500,
    keywords: 2000,
    ads: 1000,
    videos: 50, // Video access for Pro
    websites: 5,
  },
  Diamond: {
    blogs: 9999, // Unlimited
    keywords: 9999,
    ads: 9999,
    videos: 9999,
    websites: 999,
  },
};

export const PLAN_LEVELS: Record<keyof typeof PLAN_QUOTAS, number> = {
  Free: 0,
  Starter: 1,
  Pro: 2,
  Diamond: 3,
};

export type PlanType = keyof typeof PLAN_QUOTAS;

export const COMMISSION_RATES = {
  DEFAULT: 70,
  PRO: 75,
};
