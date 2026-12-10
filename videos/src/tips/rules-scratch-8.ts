import { POCKETS } from '../geo';
import type { Tip } from '../types';
import { cb, contact, ob } from './shared/half-ball-cut';

const sinkEight = (at: number) => [
  { ball: 'cue' as const, to: contact, at, dur: 0.3 },
  { ball: '8' as const, to: POCKETS.footTop, pocket: 'footTop' as const, at: at + 0.3, dur: 0.75, ease: 'roll' as const },
  { ball: 'cue' as const, to: POCKETS.footBottom, pocket: 'footBottom' as const, at: at + 0.6, dur: 1.2, ease: 'roll' as const },
];
// Misses the 8 completely and rolls into the corner.
const missAndScratch = (at: number) => [{ ball: 'cue' as const, to: POCKETS.footTop, pocket: 'footTop' as const, at, dur: 1.4, ease: 'roll' as const }];

export const rulesScratch8: Tip = {
  id: 'rules-scratch-8',
  title: 'SCRATCH ON THE 8',
  kicker: 'RACKUP RULES · 8-BALL',
  tier: 'bronze',
  hook: 'SCRATCH ON THE 8 = LOSS?',
  inlineCta: 'MORE RULES · WAITLIST IN BIO',
  steps: [
    {
      label: 'RULES FIGHT',
      caption: 'You scratched on the 8. *Did you lose?* Not always.',
      voice: 'You scratched on the eight. Did you lose? Not always.',
      seconds: 3.5,
      balls: { cue: cb, '8': ob },
      cue: { toward: [8, 0.05], strikeAt: 0.7 },
      moves: missAndScratch(0.7),
      contact: { x: 0, y: 0, tone: 'gold', note: 'Shooting the 8' },
      result: { title: 'LOSS?', sub: 'Depends on the rules', tone: 'gold', appearAt: 2.0 },
    },
    {
      label: '8 IN + SCRATCH',
      caption: 'Pot the 8 *and* scratch: that’s a *loss* under every rule set.',
      voice: 'If the eight goes in and you scratch, that’s a loss under every rule set.',
      seconds: 4.5,
      balls: { cue: cb, '8': ob },
      cue: { toward: contact, strikeAt: 0.9 },
      moves: sinkEight(0.9),
      contact: { x: 0, y: 0, tone: 'bad', note: '8 in, cue ball in' },
      result: { title: 'LOSS', sub: 'WPA · BCA · APA · bar', tone: 'bad', appearAt: 2.6 },
    },
    {
      label: 'MISS + SCRATCH',
      caption: 'Miss the 8 and scratch: *WPA/BCA* = foul, *ball in hand*. *APA* = loss.',
      voice: 'Miss it and scratch. Under WPA and BCA rules, that’s only a foul. Ball in hand. In APA it’s still a loss.',
      seconds: 5,
      balls: { cue: cb, '8': ob },
      cue: { toward: [8, 0.05], strikeAt: 0.7 },
      moves: missAndScratch(0.7),
      result: { title: 'FOUL ONLY', sub: 'WPA / BCA world rules', tone: 'good', appearAt: 2.2 },
      result2: { title: 'LOSS', sub: 'APA league rules', tone: 'bad', appearAt: 3.2 },
    },
    {
      label: 'BAR RULES?',
      caption: 'Bar rules vary. *Agree before you break.* Which rules do you play?',
      voice: 'Bar rules? Agree on this before you break. Which rules do you play? Comment.',
      seconds: 4,
      balls: { '8': ob },
      result: { title: 'ASK FIRST', sub: 'Then comment your rules', tone: 'gold', appearAt: 0.6 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
