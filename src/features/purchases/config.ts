import { Platform } from 'react-native';

/** RevenueCat entitlement that unlocks everything Pro. */
export const PRO_ENTITLEMENT = 'pro';

/** Public SDK keys (safe to ship). Set in .env / EAS env; empty = purchases disabled in this build. */
export const REVENUECAT_API_KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
  default: undefined,
});

export type PlanId = 'annual' | 'monthly' | 'lifetime';

/** Shown when the store hasn't returned products (no keys, offline, or Expo Go preview). */
export const FALLBACK_PRICES: Record<PlanId, string> = {
  annual: '$39',
  monthly: '$6.99',
  lifetime: '$79',
};

export const TRIAL_DAYS = 14;
