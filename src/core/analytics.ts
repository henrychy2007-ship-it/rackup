import type { TierId } from './types';

// The complete list of analytics events. Nothing outside this union can be sent:
// no autocapture, no screen views, no ids, no shot logs.

export interface AnalyticsEvents {
  test_completed: { tier: TierId; potting: number; speed: number; cue_ball: number; overall: number };
  card_shared: { tier: TierId };
  session_completed: Record<string, never>;
  trial_started: Record<string, never>;
  purchase_completed: { product_id: string };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

export const ANALYTICS_EVENTS: readonly AnalyticsEvent[] = [
  'test_completed',
  'card_shared',
  'session_completed',
  'trial_started',
  'purchase_completed',
];

/** Umami /api/send body. `url` is a fixed app path, never a screen or user value. */
export function umamiPayload<E extends AnalyticsEvent>(
  websiteId: string,
  name: E,
  data: AnalyticsEvents[E],
  language: string,
) {
  return {
    type: 'event' as const,
    payload: {
      website: websiteId,
      hostname: 'app.rackup',
      url: '/app',
      language,
      name,
      ...(Object.keys(data).length > 0 ? { data } : {}),
    },
  };
}
