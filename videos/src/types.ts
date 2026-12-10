import type { PocketId, Pt } from './geo';
import type { Tier } from './theme';

export type BallId = 'cue' | `${number}`;
export type Tone = 'good' | 'bad' | 'gold' | 'neutral';

/** Times are seconds from the start of the step. */
export type Move = {
  ball: BallId;
  to: Pt;
  at: number;
  dur: number;
  /** slide = constant speed then dead stop (stun); roll = decelerates (rolling ball). */
  ease?: 'slide' | 'roll';
  pocket?: PocketId;
};

export type Guide = { from: Pt; to: Pt; tone?: 'cue' | 'object' | 'bad' | 'good'; dashed?: boolean; at?: number };
export type Ghost = { at: Pt; label?: string; tone?: Tone; appearAt?: number };
export type Label = { text: string; at: Pt; tone?: Tone; appearAt: number };

export type Step = {
  /** Pill under the title, e.g. "STEP 1: AIM". */
  label: string;
  /** Caption; wrap words in *asterisks* to highlight them. */
  caption: string;
  seconds: number;
  balls: Partial<Record<BallId, Pt>>;
  moves?: Move[];
  /** Cue stick behind the cue ball, pointed at `toward`, striking at `strikeAt` (omit to just show it aiming). */
  cue?: { toward: Pt; strikeAt?: number };
  guides?: Guide[];
  ghosts?: Ghost[];
  labels?: Label[];
  /** Tip contact on the cue ball face: x/y in -1..1 (y negative = below centre). `from` animates the dot. */
  contact?: { x: number; y: number; from?: { x: number; y: number }; tone?: Tone; note: string };
  result?: { title: string; sub?: string; tone: Tone; appearAt: number };
};

export type Tip = {
  id: string;
  title: string;
  /** Small line above the title, e.g. "RACKUP TIPS · BRONZE". */
  kicker: string;
  tier: Tier;
  steps: Step[];
  endCard: { headline: string; sub: string; cta: string; seconds: number };
};
