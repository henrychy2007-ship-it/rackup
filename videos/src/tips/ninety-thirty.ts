import { add, along, ghostBall, POCKETS, scale, sub, unit, type Pt } from '../geo';
import { curveMoves } from '../paths';
import type { Tip } from '../types';

// A roughly half-ball cut into the top corner pocket.
const pocket = POCKETS.footTop;
const ob: Pt = [6.2, 1.4];
const cb: Pt = [3.2, 1.9];
const contact = ghostBall(ob, pocket);

const obDir = unit(sub(pocket, ob));
const aimDir = unit(sub(contact, cb));
// Tangent line: perpendicular to the object ball's path, on the side the cue ball is travelling.
const tangent: Pt = [-obDir[1], obDir[0]];
const tan = tangent[0] * aimDir[0] + tangent[1] * aimDir[1] > 0 ? tangent : scale(tangent, -1);
const rot = (v: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180;
  return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)];
};
// +y is down the screen, so rotating the aim line toward the tangent is a positive angle here.
const followDir = rot(aimDir, 30);

const stunEnd = add(contact, scale(tan, 2.35));
const followEnd = add(contact, scale(followDir, 1.55));
const drawEnd = add(add(contact, scale(tan, 0.9)), [-0.6, 1.0]);

const shot = (strikeAt: number) => ({
  cue: { toward: contact, strikeAt },
  objectMove: { ball: '1' as const, to: pocket, pocket: 'footTop' as const, at: strikeAt + 0.3, dur: 0.75, ease: 'roll' as const },
  cueToContact: { ball: 'cue' as const, to: contact, at: strikeAt, dur: 0.3 },
});

const s0 = shot(0.9);
const s1 = shot(1.4);
const s2 = shot(1.4);
const s3 = shot(1.4);

export const ninetyThirty: Tip = {
  id: '90-30-rule',
  title: 'THE 90/30 RULE',
  kicker: 'RACKUP TIPS · GOLD',
  tier: 'gold',
  steps: [
    {
      label: 'THE PROBLEM',
      caption: 'Clean cut… and the cue ball *scratches in the corner*.',
      voice: 'Clean cut shot. And the cue ball runs straight into the corner. You could have called that before you shot.',
      seconds: 3.6,
      balls: { cue: cb, '1': ob },
      cue: s0.cue,
      moves: [s0.cueToContact, s0.objectMove, { ball: 'cue', to: POCKETS.footBottom, pocket: 'footBottom', at: 1.2, dur: 1.25, ease: 'roll' }],
      contact: { x: 0, y: 0, tone: 'gold', note: 'Center ball' },
      result: { title: 'SCRATCH', sub: 'Saw it too late', tone: 'bad', appearAt: 2.5 },
    },
    {
      label: 'STUN = 90°',
      caption: 'No spin at contact: the cue ball leaves at *90°*, down the *tangent line*.',
      voice: 'Stun it, no spin when it hits, and the cue ball leaves at exactly ninety degrees. Down the tangent line. That was your scratch.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: s1.cue,
      guides: [
        { from: contact, to: along(ob, pocket, 1.2), tone: 'object', at: 0.2 },
        { from: contact, to: add(contact, scale(tan, 2.6)), tone: 'cue', at: 0.6 },
      ],
      labels: [{ text: '90°', at: add(contact, scale(tan, 0.15)), tone: 'gold', appearAt: 1.0 }],
      moves: [s1.cueToContact, s1.objectMove, { ball: 'cue', to: stunEnd, at: 1.7, dur: 1.4, ease: 'roll' }],
      contact: { x: 0, y: -0.15, tone: 'good', note: 'Stun: no spin at contact' },
      result: { title: '90°', sub: 'Along the tangent line', tone: 'gold', appearAt: 2.6 },
    },
    {
      label: 'FOLLOW ≈ 30°',
      caption: 'Follow bends it *forward*, to about *30°* off your aim line.',
      voice: 'Hit it with follow and the cue ball bends forward, to about thirty degrees off your aim line. Same shot, no scratch.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: s2.cue,
      guides: [
        { from: cb, to: add(contact, scale(aimDir, 1.7)), tone: 'cue', at: 0.2 },
        { from: contact, to: add(contact, scale(followDir, 1.7)), tone: 'good', at: 0.7 },
      ],
      labels: [{ text: '30°', at: add(contact, scale(followDir, 1.0)), tone: 'good', appearAt: 1.0 }],
      moves: [
        s2.cueToContact,
        s2.objectMove,
        ...curveMoves('cue', contact, add(contact, scale(tan, 0.35)), followEnd, 1.7, 1.5),
      ],
      contact: { x: 0, y: 0.55, tone: 'good', note: 'Above center' },
      result: { title: '30° OFF AIM', sub: 'Half-ball hit, natural roll', tone: 'good', appearAt: 2.7 },
    },
    {
      label: 'DRAW > 90°',
      caption: 'Draw bends it *back past 90°*. More draw, more bend.',
      voice: 'Add draw, and it bends back past ninety. The more draw, the more it bends.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: s3.cue,
      guides: [{ from: contact, to: add(contact, scale(tan, 2.4)), tone: 'cue', at: 0.2 }],
      labels: [{ text: '90°', at: add(contact, scale(tan, 1.7)), tone: 'neutral', appearAt: 0.6 }],
      moves: [
        s3.cueToContact,
        s3.objectMove,
        ...curveMoves('cue', contact, add(contact, scale(tan, 1.1)), drawEnd, 1.7, 1.6),
      ],
      contact: { x: 0, y: -0.6, tone: 'good', note: 'Below center' },
      result: { title: 'PAST 90°', sub: 'Draw pulls it back', tone: 'gold', appearAt: 2.8 },
    },
    {
      label: 'DRILL',
      caption: '*Call it*: stun, follow or draw. *Point* where it stops. Then shoot.',
      voice: 'Drill. Set this shot up. Call stun, follow, or draw, and point to where the cue ball will stop. Then shoot. Ten shots. Count your right calls.',
      seconds: 5.5,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact },
      guides: [{ from: ob, to: pocket, tone: 'object', at: 0.1 }],
      ghosts: [
        { at: followEnd, label: 'F', tone: 'good', appearAt: 0.5 },
        { at: stunEnd, label: 'S', tone: 'gold', appearAt: 0.9 },
        { at: drawEnd, label: 'D', tone: 'gold', appearAt: 1.3 },
      ],
      result: { title: 'CALL IT', sub: '10 shots · score your calls', tone: 'gold', appearAt: 1.8 },
    },
  ],
  endCard: {
    headline: 'TRAIN WITH RACKUP',
    sub: 'Drills for your level, Bronze to Master.\nNew tip every day. Link in bio.',
    cta: 'JOIN THE WAITLIST',
    seconds: 4,
    voice: 'Get drills like this for your level in RackUp. Join the waitlist, link in bio.',
  },
};

