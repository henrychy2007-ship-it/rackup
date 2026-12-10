import { add, along, contactPoint, ghostBall, POCKETS, rot, scale, sub, toRail, unit, type Pt } from '../geo';
import type { Tip } from '../types';

// Long straight-in shot. Right english squirts the cue ball left of the aim line (exaggerated to read on a phone).
const pocket = POCKETS.footBottom;
const ob: Pt = [6, 3];
const cb = along(ob, pocket, -3.4);
const ghost = ghostBall(ob, pocket);
const aim = unit(sub(ghost, cb));
const squirtDir = rot(aim, -3.2);
const hit = contactPoint(cb, squirtDir, ob) ?? ghost;
const obMissDir = unit(sub(ob, hit));
const obMissEnd = toRail(ob, obMissDir);
const cueMissEnd = add(hit, scale(rot(obMissDir, -80), 0.6));

export const squirt: Tip = {
  id: 'squirt',
  title: 'SQUIRT',
  kicker: 'RACKUP TIPS · PLATINUM',
  tier: 'platinum',
  hook: 'USING SIDE SPIN? YOUR AIM JUST MOVED',
  inlineCta: 'MORE DRILLS · WAITLIST IN BIO',
  steps: [
    {
      label: 'THE PROBLEM',
      caption: 'Dead straight, add *right english*… and it *misses*.',
      voice: 'Using side spin? Your aim just moved. Dead straight shot, add right english, and it misses.',
      seconds: 4.5,
      balls: { cue: cb, '1': ob },
      cue: { toward: ghost, strikeAt: 0.8 },
      moves: [
        { ball: 'cue', to: hit, at: 0.8, dur: 0.6 },
        { ball: '1', to: obMissEnd, at: 1.4, dur: 0.8, ease: 'roll' },
        { ball: 'cue', to: cueMissEnd, at: 1.4, dur: 0.6, ease: 'roll' },
      ],
      sfx: [{ kind: 'rail', at: 2.2 }],
      labels: [{ text: 'MISS', at: obMissEnd, tone: 'bad', appearAt: 2.2 }],
      contact: { x: 0.55, y: 0, tone: 'bad', note: 'Right english' },
      result: { title: 'MISSED', sub: 'Aimed dead center', tone: 'bad', appearAt: 2.4 },
    },
    {
      label: 'WHY: SQUIRT',
      caption: 'Side spin pushes the cue ball *off your line*, the opposite way.',
      voice: 'Side spin pushes the cue ball off your line, the opposite way. That’s squirt. The longer the shot, the bigger the miss.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      guides: [
        { from: cb, to: ghost, tone: 'cue', at: 0.2 },
        { from: cb, to: hit, tone: 'bad', at: 0.8 },
      ],
      labels: [{ text: 'SQUIRT', at: add(cb, scale(squirtDir, 1.6)), tone: 'bad', appearAt: 1.3 }],
      contact: { x: 0.55, y: 0, tone: 'bad', note: 'Right spin → goes left' },
      result: { title: 'SQUIRT', sub: 'Grows with distance', tone: 'gold', appearAt: 1.6 },
    },
    {
      label: 'FIX: PIVOT',
      caption: 'Aim at *center* first, then *pivot from your back hand* to add the spin.',
      voice: 'The fix. Aim at center first, then pivot from your back hand to add the spin. The pivot cancels the squirt.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: { toward: ghost, strikeAt: 2.2 },
      moves: [
        { ball: 'cue', to: ghost, at: 2.2, dur: 0.6 },
        { ball: '1', to: pocket, pocket: 'footBottom', at: 2.8, dur: 0.8, ease: 'roll' },
      ],
      contact: { x: 0.55, y: 0, from: { x: 0, y: 0 }, tone: 'good', note: 'Back-hand pivot' },
      result: { title: 'IN', sub: 'Pivot cancels squirt', tone: 'good', appearAt: 3.4 },
    },
    {
      label: 'DRILL',
      caption: 'Same shot three ways: *center, left, right*. Make all three.',
      voice: 'Drill. Same shot three ways. Center, left, then right english. Make all three in a row.',
      seconds: 4,
      balls: { cue: cb, '1': ob },
      cue: { toward: ghost },
      guides: [{ from: ob, to: pocket, tone: 'object', at: 0.1 }],
      result: { title: '3 IN A ROW', sub: 'Center · left · right', tone: 'gold', appearAt: 0.8 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
