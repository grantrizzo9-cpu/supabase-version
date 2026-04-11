import { db, auth } from '../firebase';
import { doc, getDoc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { PLAN_QUOTAS, PlanType, ADMIN_EMAILS, getBasePlan } from '../constants';

export type UsageType = 'blogs' | 'keywords' | 'ads' | 'videos' | 'websites';

export async function checkQuota(type: UsageType): Promise<{ allowed: boolean; remaining: number }> {
  if (!auth.currentUser?.uid) return { allowed: false, remaining: 0 };

  // Admin bypass
  if (auth.currentUser.email && ADMIN_EMAILS.includes(auth.currentUser.email)) {
    return { allowed: true, remaining: 999999 };
  }

  const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
  if (!userDoc.exists()) return { allowed: false, remaining: 0 };

  const data = userDoc.data();
  const plan = getBasePlan(data.plan || 'Free');
  const usage = data.usage || {};
  const currentUsage = usage[type] || 0;
  const quota = PLAN_QUOTAS[plan][type];

  // Check if we need to reset usage (monthly reset)
  const lastReset = usage.lastReset?.toDate();
  const now = new Date();
  const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

  if (lastReset && lastReset < oneMonthAgo) {
    // Reset usage logic could be here, but for simplicity we'll just check current
    // In a real app, a cloud function would reset these monthly
  }

  return {
    allowed: currentUsage < quota,
    remaining: Math.max(0, quota - currentUsage),
  };
}

export async function incrementUsage(type: UsageType) {
  if (!auth.currentUser?.uid) return;

  const userRef = doc(db, 'users', auth.currentUser.uid);
  await updateDoc(userRef, {
    [`usage.${type}`]: increment(1),
    'usage.lastUpdate': serverTimestamp(),
  });
}
