import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { umamiPayload, type AnalyticsEvent, type AnalyticsEvents } from '@/core/analytics';

// Plain HTTP to Umami: no SDK, no device or account id, no autocapture. Failures are ignored.
const HOST = process.env.EXPO_PUBLIC_UMAMI_HOST ?? 'https://cloud.umami.is';
const WEBSITE_ID = process.env.EXPO_PUBLIC_UMAMI_WEBSITE_ID;

export function track<E extends AnalyticsEvent>(name: E, data: AnalyticsEvents[E]): void {
  if (__DEV__) {
    console.log('[analytics:dev, not sent]', name, data);
    return;
  }
  if (!WEBSITE_ID) return;
  const language = Intl.DateTimeFormat().resolvedOptions().locale;
  fetch(`${HOST}/api/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Umami drops requests without a browser-like UA.
      'User-Agent': `Mozilla/5.0 (RackUp ${Constants.expoConfig?.version ?? ''}; ${Platform.OS})`,
    },
    body: JSON.stringify(umamiPayload(WEBSITE_ID, name, data, language)),
  }).catch(() => undefined);
}
