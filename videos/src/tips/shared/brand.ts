import type { Tip } from '../../types';

/** Reel 1 got views but no follows, so every video ends on an explicit, spoken follow ask. */
export const FOLLOW_END: Tip['endCard'] = {
  headline: 'FOLLOW @RACKUP.POOL',
  sub: 'A new drill every day',
  cta: 'FREE DRILL SHEET · LINK IN BIO',
  seconds: 1.8,
  voice: 'Follow for a new drill every day.',
};

export const INLINE_CTA = 'FOLLOW FOR A DRILL A DAY';
