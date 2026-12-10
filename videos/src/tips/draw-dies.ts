import { add, along, ghostBall, POCKETS, scale, sub, unit, type Pt } from '../geo';
import type { Tip } from '../types';

// Long straight-in shot: a slow draw arrives rolling and follows; a firm one still has backspin and comes back.
const pocket = POCKETS.footBottom;
const ob: Pt = [6, 3];
const cb = along(ob, pocket, -3.6);
const ghost = ghostBall(ob, pocket);
const d = unit(sub(pocket, ob));
const mid = (k: number) => add(cb, scale(sub(ghost, cb), k));

export const drawDies: Tip = {
  id: 'draw-dies',
  title: 'WHY YOUR DRAW DIES',
  kicker: 'RACKUP TIPS · SILVER',
  tier: 'silver',
  hook: 'YOUR DRAW SHOT DIES. HERE’S WHY',
  inlineCta: 'MORE DRILLS · WAITLIST IN BIO',
  steps: [
    {
      label: 'THE PROBLEM',
      caption: 'You hit it *low*… and the cue ball *rolls forward* anyway.',
      voice: 'Your draw shot dies because of speed, not spin. You hit it low, and it still rolls forward.',
      seconds: 4.5,
      balls: { cue: cb, '1': ob },
      cue: { toward: ghost, strikeAt: 0.6 },
      moves: [
        { ball: 'cue', to: ghost, at: 0.6, dur: 1.3, ease: 'roll' },
        { ball: '1', to: pocket, pocket: 'footBottom', at: 1.9, dur: 0.8, ease: 'roll' },
        { ball: 'cue', to: add(ghost, scale(d, 0.6)), at: 1.9, dur: 0.9, ease: 'roll' },
      ],
      labels: [{ text: 'NO DRAW', at: add(ghost, scale(d, 0.6)), tone: 'bad', appearAt: 2.8 }],
      contact: { x: 0, y: -0.6, tone: 'gold', note: 'Low, but soft' },
      result: { title: 'DIED', sub: 'Followed instead', tone: 'bad', appearAt: 2.9 },
    },
    {
      label: 'WHY',
      caption: 'Backspin *wears off* on the cloth. Slow ball, long trip: it’s *rolling* at contact.',
      voice: 'Backspin wears off on the cloth. A slow ball on a long trip is rolling by the time it gets there.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: { toward: ghost, strikeAt: 0.5 },
      moves: [{ ball: 'cue', to: ghost, at: 0.5, dur: 2.4, ease: 'roll' }],
      labels: [
        { text: 'BACKSPIN', at: mid(0.15), tone: 'good', appearAt: 0.7 },
        { text: 'SLIDING', at: mid(0.5), tone: 'gold', appearAt: 1.3 },
        { text: 'ROLLING', at: mid(0.88), tone: 'bad', appearAt: 2.2 },
      ],
      contact: { x: 0, y: -0.6, tone: 'gold', note: 'Spin fades with distance' },
      result: { title: 'SPIN FADES', sub: 'Slower = sooner', tone: 'gold', appearAt: 2.6 },
    },
    {
      label: 'THE FIX',
      caption: 'Same low tip, *more speed*. The spin *survives the trip*.',
      voice: 'Same low tip, more speed. The spin survives the trip, and the cue ball comes back.',
      seconds: 4.5,
      balls: { cue: cb, '1': ob },
      cue: { toward: ghost, strikeAt: 0.7 },
      moves: [
        { ball: 'cue', to: ghost, at: 0.7, dur: 0.45 },
        { ball: '1', to: pocket, pocket: 'footBottom', at: 1.15, dur: 0.5, ease: 'roll' },
        { ball: 'cue', to: along(ghost, cb, 1.8), at: 1.15, dur: 1.4, ease: 'roll' },
      ],
      labels: [{ text: 'DRAW', at: along(ghost, cb, 1.8), tone: 'good', appearAt: 2.5 }],
      contact: { x: 0, y: -0.6, tone: 'good', note: 'Low and firm' },
      result: { title: 'DRAW', sub: 'Speed keeps the spin', tone: 'good', appearAt: 2.6 },
    },
    {
      label: 'DRILL',
      caption: 'Start *one diamond* apart. Draw back a diamond, then *add a diamond*.',
      voice: 'Drill. Start one diamond apart and draw back a diamond. Make it three times, then add a diamond.',
      seconds: 4.5,
      balls: { '1': ob },
      guides: [{ from: ob, to: pocket, tone: 'object', at: 0.1 }],
      ghosts: [
        { at: along(ob, pocket, -1.2), label: '1', tone: 'gold', appearAt: 0.4 },
        { at: along(ob, pocket, -2.2), label: '2', tone: 'gold', appearAt: 0.8 },
        { at: along(ob, pocket, -3.2), label: '3', tone: 'gold', appearAt: 1.2 },
      ],
      result: { title: '3 THEN BACK', sub: 'Add a diamond each time', tone: 'gold', appearAt: 1.6 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
