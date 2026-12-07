import type { AttemptResult, Skill } from '@/core/types';

/** Bump when setup instructions change meaningfully; stored on every session. */
export const RATING_TEST_CONTENT_VERSION = 1;

export const DISCLAIMER = 'RackUp rating. Self-logged. Not FargoRate or APA.';
export const PRIVACY_COPY =
  'Practice data stays on your phone. Purchases and anonymous product events are the only network calls.';
export const TEST_TIME_COPY = 'Allow about 25 minutes, including picking up balls.';

export interface SkillBrief {
  name: string;
  short: string;
  setup: string[];
  scoring: string;
}

// Setup text is v1 and will be tuned after table trials.
export const SKILL_BRIEFS: Record<Skill, SkillBrief> = {
  potting: {
    name: 'Potting',
    short: 'Medium cut',
    setup: [
      'Object ball on the foot spot.',
      'Cue ball on the centre string, half a diamond off centre.',
      'Cut the object ball into the foot corner on the far side (about 30°).',
      'Reset the same layout every shot.',
    ],
    scoring: 'Make: the object ball drops cleanly. Anything else is a Miss.',
  },
  speed: {
    name: 'Speed',
    short: 'Stop shot',
    setup: [
      'Straight-in shot to a corner pocket, object ball 1 diamond out.',
      'Cue ball about 3 diamonds behind it on the same line.',
      'The zone is 1 diamond long, centred where the object ball sat.',
    ],
    scoring: 'In zone: pot and stop inside it. Close: within half a diamond of it. Missed the pot? Tap Out.',
  },
  cueBall: {
    name: 'Cue ball',
    short: 'Follow to head string',
    setup: [
      'Same layout as Potting.',
      'Pot it with follow: the cue ball comes off the foot rail and runs back up the table.',
      'Zone: a band 1 diamond deep across the table, centred on the head string. Mark the ends with chalk.',
    ],
    scoring: 'In zone: pot and the cue ball stops in the band. Close: within half a diamond of it. Missed the pot? Tap Out.',
  },
};

export const RESULT_LABELS: Record<AttemptResult, string> = {
  make: 'Make',
  miss: 'Miss',
  in: 'In zone',
  close: 'Close',
  out: 'Out',
};
