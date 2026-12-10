import { add, along, ghostBall, POCKETS, rot, scale, sub, tangentDir, unit, type Pt } from '../geo';
import type { Tip } from '../types';

// Two balls left: the 1 into the top corner, then the 2 into the bottom side pocket.
const p1 = POCKETS.footTop;
const p2 = POCKETS.sideBottom;
const b1: Pt = [6.2, 1.0];
const b2: Pt = [5.4, 3.55];
const g1 = ghostBall(b1, p1);
const g2 = ghostBall(b2, p2);
const d1 = unit(sub(p1, b1));

// Amateur: dead straight on the 1, stops, and is left a near-impossible cut on the 2.
const amCb = along(b1, p1, -2.2);
// Pro: a 30° angle on the 1, so stun sends the cue ball down the tangent line into shape for the 2.
const proAim = rot(d1, 30);
const proCb = add(g1, scale(proAim, -2.0));
const proEnd = add(g1, scale(tangentDir(d1, proAim), 2.3));
const zone = { from: [proEnd[0] - 0.45, proEnd[1] - 0.35] as Pt, to: [proEnd[0] + 0.45, proEnd[1] + 0.35] as Pt };

export const leaveAnAngle: Tip = {
  id: 'leave-an-angle',
  title: 'LEAVE AN ANGLE',
  kicker: 'RACKUP PRO VS AMATEUR · SILVER',
  tier: 'silver',
  hook: 'STRAIGHT-IN SHOTS ARE A TRAP',
  inlineCta: 'MORE DRILLS · WAITLIST IN BIO',
  steps: [
    {
      label: 'AMATEUR',
      caption: 'Dead *straight in* on the 1. Pot it, stop… and you’re *stuck*.',
      voice: 'Straight-in shots are a trap. Dead straight on the one, pot it, stop, and now you’re stuck.',
      seconds: 4.5,
      balls: { cue: amCb, '1': b1, '2': b2 },
      cue: { toward: g1, strikeAt: 0.7 },
      moves: [
        { ball: 'cue', to: g1, at: 0.7, dur: 0.4 },
        { ball: '1', to: p1, pocket: 'footTop', at: 1.1, dur: 0.6, ease: 'roll' },
      ],
      guides: [
        { from: g1, to: g2, tone: 'bad', at: 2.0 },
        { from: b2, to: p2, tone: 'object', at: 2.2 },
      ],
      labels: [{ text: 'BRUTAL CUT', at: b2, tone: 'bad', appearAt: 2.6 }],
      result: { title: 'STUCK', sub: 'Thin cut on the 2', tone: 'bad', appearAt: 2.8 },
    },
    {
      label: 'PRO',
      caption: 'Pro leaves an *angle* on the 1. The cue ball *rolls into shape*.',
      voice: 'A pro leaves an angle on the one. Now the cue ball has somewhere to go, right into shape for the two.',
      seconds: 5,
      balls: { cue: proCb, '1': b1, '2': b2 },
      cue: { toward: g1, strikeAt: 0.7 },
      moves: [
        { ball: 'cue', to: g1, at: 0.7, dur: 0.4 },
        { ball: '1', to: p1, pocket: 'footTop', at: 1.1, dur: 0.6, ease: 'roll' },
        { ball: 'cue', to: proEnd, at: 1.1, dur: 1.3, ease: 'roll' },
      ],
      guides: [
        { from: proEnd, to: g2, tone: 'good', at: 2.6 },
        { from: b2, to: p2, tone: 'object', at: 2.6 },
      ],
      labels: [{ text: 'EASY', at: proEnd, tone: 'good', appearAt: 2.5 }],
      contact: { x: 0, y: -0.1, tone: 'good', note: 'Stun' },
      result: { title: 'SHAPE', sub: 'Straight-ish on the 2', tone: 'good', appearAt: 2.8 },
    },
    {
      label: 'WHY',
      caption: 'Straight in, the cue ball only goes *forward or back*. An angle *opens the table*.',
      voice: 'Straight in, the cue ball can only go forward or back. An angle opens up the whole table.',
      seconds: 4.5,
      balls: { '1': b1, '2': b2 },
      guides: [
        { from: amCb, to: add(g1, scale(d1, -0.01)), tone: 'bad', at: 0.2 },
        { from: g1, to: proEnd, tone: 'good', at: 1.0 },
      ],
      zones: [{ ...zone, tone: 'good', appearAt: 1.5 }],
      result: { title: 'ANGLE = OPTIONS', sub: 'Plan two balls ahead', tone: 'gold', appearAt: 1.6 },
    },
    {
      label: 'DRILL',
      caption: 'Pot the 1 and land in the *box*. 10 tries. Comment your score.',
      voice: 'Drill. Pot the one and land in the box. Ten tries. Comment your score.',
      seconds: 4,
      balls: { cue: proCb, '1': b1, '2': b2 },
      cue: { toward: g1 },
      zones: [{ ...zone, tone: 'gold', appearAt: 0.2 }],
      result: { title: 'SCORE /10', sub: '6 = Silver · 8 = Gold', tone: 'gold', appearAt: 0.8 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
