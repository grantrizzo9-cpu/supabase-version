export const PLAN_QUOTAS = {
  Free: {
    blogs: 0,
    keywords: 5,
    ads: 2,
    videos: 0,
    websites: 0,
  },
  Starter: {
    blogs: 10,
    keywords: 50,
    ads: 20,
    videos: 5,
    websites: 1,
  },
  Pro: {
    blogs: 100,
    keywords: 500,
    ads: 200,
    videos: 50,
    websites: 5,
  },
  Diamond: {
    blogs: 1000,
    keywords: 5000,
    ads: 2000,
    videos: 500,
    websites: 999, // Unlimited effectively
  },
};

export type PlanType = keyof typeof PLAN_QUOTAS;

export const COMMISSION_RATES = {
  DEFAULT: 70,
  PRO: 75,
};
