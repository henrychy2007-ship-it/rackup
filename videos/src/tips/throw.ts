import { add, ghostBall, POCKETS, rot, scale, sub, toRail, unit, type Pt } from '../geo';
import type { Tip } from '../types';

// Thin cut into the top corner. Throw drags the object ball toward the cue ball's line, so it misses thick.
const pocket = POCKETS.footTop;
const ob: Pt = [5.6, 1.3];
const cb: Pt = [3.15, 0.6];
const contact = ghostBall(ob, pocket);
const aimDir = unit(sub(contact, cb));
const obDir = unit(sub(pocket, ob));
// Rotate the object ball's line toward the cue ball's travel (exaggerated so it reads on a phone).
const cross = aimDir[0] * obDir[1] - aimDir[1] * obDir[0];
const thrownDir = rot(obDir, cross < 0 ? 7 : -7);
const thrownEnd = toRail(ob, thrownDir);
// Outside english sits on the side away from the cut.
const outside = cross < 0 ? 0.55 : -0.55;

const cueAfter = (at: number, k: number) => ({ ball: 'cue' as const, to: add(contact, scale(rot(aimDir, cross < 0 ? 62 : -62), k)), at, dur: 0.9, ease: 'roll' as const });

export const throwTip: Tip = {
  id: 'throw',
  title: 'CUT-INDUCED THROW',
  kicker: 'RACKUP TIPS · GOLD',
  tier: 'gold',
  hook: 'SLOW CUT SHOTS MISS THICK',
  inlineCta: 'MORE DRILLS · WAITLIST IN BIO',
  steps: [
    {
      label: 'THE PROBLEM',
      caption: 'Slow *thin cut*… and it misses *thick*. Every time.',
      voice: 'Slow cut shots miss thick. It’s not your aim. It’s physics.',
      seconds: 4,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact, strikeAt: 0.6 },
      moves: [
        { ball: 'cue', to: contact, at: 0.6, dur: 0.75 },
        { ball: '1', to: thrownEnd, at: 1.35, dur: 0.9, ease: 'roll' },
        cueAfter(1.35, 0.5),
      ],
      sfx: [{ kind: 'rail', at: 2.2 }],
      labels: [{ text: 'THICK', at: thrownEnd, tone: 'bad', appearAt: 2.25 }],
      contact: { x: 0, y: 0, tone: 'gold', note: 'Soft, center ball' },
      result: { title: 'MISSED THICK', sub: 'Aim was right', tone: 'bad', appearAt: 2.4 },
    },
    {
      label: 'WHY: THROW',
      caption: 'At slow speed, *friction drags* the object ball along with the cue ball.',
      voice: 'At slow speed, friction grabs the object ball and drags it along with the cue ball. That’s throw.',
      seconds: 5,
      balls: { cue: contact, '1': ob },
      guides: [
        { from: ob, to: pocket, tone: 'object', at: 0.2 },
        { from: ob, to: thrownEnd, tone: 'bad', at: 0.9 },
        { from: cb, to: contact, tone: 'cue', at: 0.2 },
      ],
      labels: [{ text: 'THROW', at: add(ob, scale(thrownDir, 0.6)), tone: 'bad', appearAt: 1.4 }],
      contact: { x: 0, y: 0, tone: 'gold', note: 'Grip = throw' },
      result: { title: 'THROW', sub: 'Worst on slow, thin cuts', tone: 'gold', appearAt: 1.6 },
    },
    {
      label: 'FIX 1: SPEED',
      caption: 'Hit it *firmer*. Faster balls *slide apart* before friction grabs.',
      voice: 'Fix one. Hit it firmer. Faster balls slide apart before friction can grab.',
      seconds: 4.5,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact, strikeAt: 0.9 },
      moves: [
        { ball: 'cue', to: contact, at: 0.9, dur: 0.32 },
        { ball: '1', to: pocket, pocket: 'footTop', at: 1.22, dur: 0.5, ease: 'roll' },
        { ...cueAfter(1.22, 1.6), dur: 1.0 },
      ],
      contact: { x: 0, y: 0, tone: 'good', note: 'Same aim, more pace' },
      result: { title: 'IN', sub: 'Firmer = less throw', tone: 'good', appearAt: 1.9 },
    },
    {
      label: 'FIX 2: OUTSIDE',
      caption: 'Or add *outside english*. The spin *cancels* the throw.',
      voice: 'Fix two. Add outside english. The spin cancels the throw, even at soft speed.',
      seconds: 4.5,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact, strikeAt: 0.9 },
      moves: [
        { ball: 'cue', to: contact, at: 0.9, dur: 0.7 },
        { ball: '1', to: pocket, pocket: 'footTop', at: 1.6, dur: 0.9, ease: 'roll' },
        cueAfter(1.6, 0.6),
      ],
      contact: { x: outside, y: 0, from: { x: 0, y: 0 }, tone: 'good', note: 'Outside english' },
      result: { title: 'IN', sub: 'Soft speed, no throw', tone: 'good', appearAt: 2.5 },
    },
    {
      label: 'DRILL',
      caption: 'Soft speed, *5 in a row*. Then the same with outside english.',
      voice: 'Drill. Five in a row at soft speed, then five more with outside english.',
      seconds: 4,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact },
      guides: [{ from: ob, to: pocket, tone: 'object', at: 0.1 }],
      result: { title: '5 + 5', sub: 'Soft, then outside english', tone: 'gold', appearAt: 0.8 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
