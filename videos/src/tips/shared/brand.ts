import type { Tip } from '../../types';

/** One shared ending for every Reel: follow ask, then the waitlist (the bio link is the Tally waitlist form). */
export const FOLLOW_END: Tip['endCard'] = {
  headline: 'FOLLOW @RACKUP.POOL',
  sub: 'A new drill every day',
  cta: 'JOIN THE WAITLIST · LINK IN BIO',
  seconds: 1.8,
  voice: 'Follow for a new drill every day, and join the waitlist in bio.',
};

/** Shown in the kicker row during the last step. */
export const INLINE_CTA = 'FOLLOW FOR A DRILL A DAY';
