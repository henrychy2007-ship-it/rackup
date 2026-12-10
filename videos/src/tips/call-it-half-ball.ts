import { add, scale } from '../geo';
import { curveMoves } from '../paths';
import type { Tip } from '../types';
import { cb, contact, followDir, followEnd, ob, shot, stunEnd, drawEnd, tan } from './shared/half-ball-cut';

const quiz = [
  { at: stunEnd, label: 'A', tone: 'gold' as const },
  { at: followEnd, label: 'B', tone: 'gold' as const },
  { at: drawEnd, label: 'C', tone: 'gold' as const },
];
const s = shot(1.1);

export const callItHalfBall: Tip = {
  id: 'call-it-half-ball',
  title: 'CALL IT: FOLLOW',
  kicker: 'RACKUP CALL IT · GOLD',
  tier: 'gold',
  hook: 'WHERE DOES THE CUE BALL GO?',
  inlineCta: 'MORE DRILLS · WAITLIST IN BIO',
  steps: [
    {
      label: 'CALL IT',
      caption: 'Half-ball cut, *follow*. Where does the cue ball go? *A, B or C?*',
      voice: 'Half-ball cut with follow. Where does the cue ball go? A, B or C? Lock it in.',
      seconds: 5,
      hold: 4.6,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact },
      ghosts: quiz.map((q, i) => ({ ...q, appearAt: 0.3 + i * 0.25 })),
      contact: { x: 0, y: 0.55, tone: 'good', note: 'Follow: above center' },
      result: { title: 'A, B OR C?', sub: 'Comment before it plays', tone: 'gold', appearAt: 1.2 },
    },
    {
      label: 'ANSWER',
      caption: 'It’s *B*. Follow bends it *forward*, about 30° off the aim line.',
      voice: 'It’s B. Follow bends the cue ball forward, about thirty degrees off your aim line.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: s.cue,
      ghosts: quiz,
      moves: [s.cueToContact, s.objectMove, ...curveMoves('cue', contact, add(contact, scale(tan, 0.35)), followEnd, 1.4, 1.5)],
      guides: [{ from: contact, to: add(contact, scale(followDir, 1.7)), tone: 'good', at: 1.6 }],
      labels: [{ text: '30°', at: add(contact, scale(followDir, 1.0)), tone: 'good', appearAt: 2.0 }],
      contact: { x: 0, y: 0.55, tone: 'good', note: 'Follow: above center' },
      result: { title: 'B: FOLLOW', sub: '≈30° off the aim line', tone: 'good', appearAt: 2.6 },
    },
    {
      label: 'A AND C',
      caption: '*A* is stun: 90°, the tangent line. *C* is draw: back past 90°.',
      voice: 'A is stun, ninety degrees down the tangent line. C is draw, back past ninety.',
      seconds: 5,
      balls: { '1': ob },
      ghosts: quiz,
      guides: [
        { from: contact, to: stunEnd, tone: 'cue', at: 0.2 },
        { from: contact, to: drawEnd, tone: 'cue', at: 1.4 },
      ],
      labels: [
        { text: 'STUN 90°', at: stunEnd, tone: 'gold', appearAt: 0.6 },
        { text: 'DRAW', at: drawEnd, tone: 'gold', appearAt: 1.8 },
      ],
      result: { title: 'A = STUN', sub: 'Leaves at 90°', tone: 'gold', appearAt: 0.6 },
      result2: { title: 'C = DRAW', sub: 'Bends back past 90°', tone: 'gold', appearAt: 1.8 },
    },
    {
      label: 'SEND IT',
      caption: 'Got it right? *Send this* to the friend who’d get it wrong.',
      voice: 'Got it right? Send this to the friend who’d get it wrong.',
      seconds: 3.5,
      balls: { cue: followEnd },
      ghosts: quiz,
      result: { title: 'SEND IT', sub: 'Then comment your answer', tone: 'gold', appearAt: 0.4 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
