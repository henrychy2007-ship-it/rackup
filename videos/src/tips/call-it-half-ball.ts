import { add, scale } from '../geo';
import { curveMoves } from '../paths';
import type { Pt } from '../geo';
import type { Tip } from '../types';
import { FOLLOW_END } from './shared/brand';
import { aimDir, cb, contact, drawEnd, followDir, followEnd, ob, shot, stunEnd, tan } from './shared/half-ball-cut';

/** Lesson 2: problem → mistake → proof → fix, then the same shot as a scored RackUp drill. */
const quiz = [
  { at: stunEnd, label: 'A', tone: 'gold' as const },
  { at: followEnd, label: 'B', tone: 'gold' as const },
  { at: drawEnd, label: 'C', tone: 'gold' as const },
];
const s = shot(1.0);
const play = [s.cueToContact, s.objectMove, ...curveMoves('cue', contact, add(contact, scale(tan, 0.35)), followEnd, 1.3, 1.5)];
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const box = { from: add(followEnd, [-0.45, -0.4]) as Pt, to: add(followEnd, [0.45, 0.4]) as Pt };

export const callItHalfBall: Tip = {
  id: 'call-it-half-ball',
  title: 'WHERE DOES IT GO?',
  kicker: 'RACKUP LESSONS · GOLD',
  tier: 'gold',
  lesson: 2,
  hook: 'WHERE DOES THE WHITE GO?',
  steps: [
    {
      chapter: 'THE PROBLEM',
      headline: 'WHERE DOES THE WHITE *GO*?',
      label: 'CALL IT',
      caption: 'Half-ball cut, rolling cue ball. *A, B or C?*',
      voice: 'Half-ball cut, rolling cue ball. Where does the white go? A, B or C? Lock it in.',
      seconds: 5,
      hold: 4.2,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact },
      ghosts: quiz.map((q, i) => ({ ...q, appearAt: 0.3 + i * 0.25 })),
      contact: { x: 0, y: 0.45, tone: 'good', note: 'Rolling: a bit above center' },
      result: { title: 'A, B OR C?', sub: 'Comment before it plays', tone: 'gold', appearAt: 1.2 },
    },
    {
      chapter: 'THE MISTAKE',
      headline: 'MOST PLAYERS SAY *A*.',
      label: 'THE MISTAKE',
      caption: 'Straight down the *tangent line*? Only with *stun*.',
      voice: 'Most players say A, straight down the tangent line. But that only happens with stun.',
      seconds: 4,
      zoom: { at: mid(contact, stunEnd), scale: 1.45 },
      balls: { cue: contact, '1': ob },
      ghosts: [{ at: stunEnd, label: 'A', tone: 'bad' }],
      guides: [{ from: contact, to: stunEnd, tone: 'bad', at: 0.3 }],
      labels: [{ text: 'TANGENT LINE', at: mid(contact, stunEnd), tone: 'bad', appearAt: 0.8 }],
      result: { title: 'ONLY WITH STUN', sub: 'No roll on the white', tone: 'bad', appearAt: 1.4 },
    },
    {
      chapter: 'THE PROOF',
      headline: 'IT BENDS *30°*.',
      headlineTone: 'good',
      label: 'THE PROOF',
      caption: 'It’s *B*. A rolling white bends *about 30°* off your aim line.',
      voice: 'It’s B. A rolling cue ball bends about thirty degrees off your aim line. That’s Doctor Dave’s thirty degree rule, from Colorado State.',
      seconds: 5,
      zoom: { at: mid(contact, followEnd), scale: 1.3 },
      balls: { cue: cb, '1': ob },
      cue: s.cue,
      ghosts: [{ at: followEnd, label: 'B', tone: 'good' }],
      moves: play,
      guides: [
        { from: contact, to: add(contact, scale(aimDir, 1.7)), tone: 'cue', at: 1.4 },
        { from: contact, to: add(contact, scale(followDir, 1.7)), tone: 'good', at: 1.8 },
      ],
      labels: [{ text: '30°', at: add(contact, scale(followDir, 1.0)), tone: 'good', appearAt: 2.2 }],
      source: { title: 'DR. DAVE’S 30° RULE', url: 'billiards.colostate.edu', appearAt: 2.4 },
    },
    {
      chapter: 'THE FIX',
      headline: 'MAKE A *PEACE SIGN*.',
      headlineTone: 'good',
      label: 'THE FIX',
      caption: 'One finger on your *aim line*. The other is where the *white goes*.',
      voice: 'The fix: make a peace sign. Point one finger down your aim line. The other finger is where the white goes.',
      seconds: 5,
      zoom: { at: add(contact, scale(mid(aimDir, followDir), 0.8)), scale: 1.6 },
      balls: { cue: contact, '1': ob },
      guides: [
        { from: contact, to: add(contact, scale(aimDir, 1.6)), tone: 'cue', dashed: false, at: 0.3 },
        { from: contact, to: add(contact, scale(followDir, 1.6)), tone: 'good', dashed: false, at: 0.9 },
      ],
      labels: [
        { text: 'AIM LINE', at: add(contact, scale(aimDir, 1.35)), tone: 'neutral', appearAt: 0.6 },
        { text: 'WHITE GOES', at: add(contact, scale(followDir, 1.35)), tone: 'good', appearAt: 1.2 },
      ],
      result: { title: '✌ = 30°', sub: 'Works for most cuts', tone: 'good', appearAt: 1.6 },
    },
    {
      chapter: 'RACKUP DRILL · GOLD',
      headline: 'NOW *SCORE* IT.',
      headlineTone: 'good',
      label: 'RACKUP DRILL',
      caption: '10 shots. Pot it *and* land in the box = *2 pts*. *14/20 is Gold.*',
      voice: 'Now score it, RackUp style. Ten shots. Pot it and land in the box for two points. Fourteen out of twenty is Gold. Comment your score.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: s.cue,
      moves: play,
      zones: [{ ...box, tone: 'good', appearAt: 0.2, label: '2 PTS' }],
      result: { title: '14/20 = GOLD', sub: 'Comment your score', tone: 'gold', appearAt: 2.6 },
      contact: { x: 0, y: 0.45, tone: 'good', note: 'Pot only = 1 pt' },
    },
  ],
  endCard: FOLLOW_END,
};
