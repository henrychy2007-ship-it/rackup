import { add, ghostBall, POCKETS, scale, sub, unit, type Pt } from '../geo';
import type { Shot, Tip } from '../types';
import { FOLLOW_END } from './shared/brand';
import { cb, contact, ob } from './shared/half-ball-cut';

/**
 * Lesson 4: scratching on the 8. WPA/BCA world rules: a scratch on the 8 is a loss only if the 8 is pocketed,
 * otherwise a foul with ball in hand. APA: scratching while shooting the 8 loses either way.
 */
const sinkEight = (at: number) => [
  { ball: 'cue' as const, to: contact, at, dur: 0.3 },
  { ball: '8' as const, to: POCKETS.footTop, pocket: 'footTop' as const, at: at + 0.3, dur: 0.75, ease: 'roll' as const },
  { ball: 'cue' as const, to: POCKETS.footBottom, pocket: 'footBottom' as const, at: at + 0.6, dur: 1.2, ease: 'roll' as const },
];
const missAt: Pt = [8, 0.05];
const missAndScratch = (at: number) => [{ ball: 'cue' as const, to: POCKETS.footTop, pocket: 'footTop' as const, at, dur: 1.4, ease: 'roll' as const }];

// A straight-in 8 for the stop-shot fix.
const eight: Pt = [6.7, 0.9];
const sDir = unit(sub(POCKETS.footTop, eight));
const sContact = ghostBall(eight, POCKETS.footTop);
const sCb = add(sContact, scale(sDir, -2.1));
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

const shot = {
  pov: (focus: Pt, look: Pt, scale = 2.2): Shot => ({ at: 0, view: 'low', focus, look, scale, shooter: true, height: 0.64 }),
  top: (focus: Pt, scale = 2.3): Shot => ({ at: 0, view: 'top', focus, scale }),
};

export const rulesScratch8: Tip = {
  id: 'rules-scratch-8',
  title: 'SCRATCH ON THE 8',
  kicker: 'RACKUP LESSONS · RULES',
  tier: 'bronze',
  lesson: 4,
  hook: 'ON THE 8. YOU SCRATCH.',
  steps: [
    {
      chapter: 'THE PROBLEM',
      headline: 'ON THE 8. YOU *SCRATCH*.',
      label: 'THE PROBLEM',
      caption: 'On the 8. You scratch.',
      voice: 'You’re on the eight. And you scratch.',
      seconds: 3,
      shots: [shot.pov(cb, missAt)],
      balls: { cue: cb, '8': ob },
      cue: { toward: missAt, strikeAt: 0.6 },
      moves: missAndScratch(0.6),
      ghosts: [{ at: POCKETS.footTop, label: '✕', tone: 'bad', appearAt: 1.9 }],
    },
    {
      chapter: 'THE PROBLEM',
      headline: 'LOSS, OR *BALL IN HAND*?',
      label: 'THE PROBLEM',
      caption: 'Loss, or ball in hand?',
      voice: 'Half the bar says you lost. The other half says ball in hand.',
      seconds: 3.5,
      shots: [shot.top(mid(cb, ob), 2.3)],
      balls: { '8': ob },
      labels: [
        { text: 'LOSS?', at: add(ob, [-1.2, 0.2]), tone: 'bad', appearAt: 0.4 },
        { text: 'BALL IN HAND?', at: add(ob, [-0.3, 1.0]), tone: 'good', appearAt: 1.6 },
      ],
    },
    {
      chapter: 'THE RULE 01/02',
      headline: '8 IN AND YOU SCRATCH? *LOSS*.',
      label: 'RULE 1',
      caption: '8 in and scratch: loss.',
      voice: 'Rule one. The eight goes in and you scratch? That’s a loss, everywhere.',
      seconds: 4,
      shots: [shot.top([6.4, 2], 2.2)],
      balls: { cue: cb, '8': ob },
      cue: { toward: contact, strikeAt: 0.4 },
      moves: sinkEight(0.4),
      labels: [{ text: 'LOSS · EVERY RULE SET', at: [5.2, 2.6], tone: 'bad', appearAt: 2.0 }],
      card: { kind: 'number', n: '01' },
    },
    {
      chapter: 'THE RULE 02/02',
      headline: 'MISS AND SCRATCH? *IT DEPENDS*.',
      label: 'RULE 2',
      caption: 'Miss and scratch: it depends.',
      voice: 'Rule two. You miss the eight and scratch. That’s where the rules split.',
      seconds: 4,
      shots: [shot.pov(cb, missAt)],
      balls: { cue: cb, '8': ob },
      cue: { toward: missAt, strikeAt: 0.4 },
      moves: missAndScratch(0.4),
      card: { kind: 'number', n: '02' },
    },
    {
      chapter: 'THE SPLIT',
      headline: 'WPA: +FOUL.+ APA: *LOSS*.',
      label: 'THE SPLIT',
      caption: 'WPA: foul. APA: loss.',
      voice: 'World rules, WPA and BCA: only a foul, ball in hand. APA league: it’s a loss.',
      seconds: 4.5,
      hold: 3.2,
      balls: {},
      card: {
        kind: 'versus',
        left: { tag: 'WPA · BCA WORLD RULES', title: 'FOUL', sub: 'Opponent gets ball in hand', tone: 'good' },
        right: { tag: 'APA LEAGUE', title: 'LOSS', sub: 'Scratch on the 8 = game over', tone: 'bad' },
      },
    },
    {
      chapter: 'THE FIX',
      headline: 'AGREE *BEFORE* YOU BREAK.',
      headlineTone: 'good',
      label: 'THE FIX',
      caption: 'Agree before you break.',
      voice: 'The fix: agree on the rules before you break. Ten seconds saves the argument.',
      seconds: 4,
      hold: 2.0,
      balls: {},
      card: { kind: 'word', small: 'BEFORE THE BREAK', big: 'ASK', sub: 'WPA  ·  APA  ·  BAR RULES' },
    },
    {
      chapter: 'THE BETTER FIX',
      headline: 'EVEN BETTER: *DON’T* SCRATCH.',
      headlineTone: 'good',
      label: 'BETTER FIX',
      caption: 'Stop the white dead.',
      voice: 'Even better? Don’t scratch. On a straight eight, stop the cue ball dead.',
      seconds: 4,
      shots: [shot.pov(sCb, eight, 2.3)],
      balls: { cue: sCb, '8': eight },
      cue: { toward: sContact, strikeAt: 0.6 },
      moves: [
        { ball: 'cue', to: sContact, at: 0.6, dur: 0.45, ease: 'slide' },
        { ball: '8', to: POCKETS.footTop, pocket: 'footTop', at: 1.05, dur: 0.7, ease: 'roll' },
      ],
      labels: [{ text: 'STOP', at: sContact, tone: 'good', appearAt: 1.4 }],
    },
    {
      chapter: 'RACKUP DRILL · BRONZE',
      headline: '10 EIGHT-BALLS. HOW MANY *STOP*?',
      headlineTone: 'good',
      label: 'RACKUP DRILL',
      caption: '10 eight-balls. How many stop?',
      voice: 'RackUp drill. Ten straight eight-balls, stop the white dead. How many stop?',
      seconds: 4,
      balls: { cue: sCb, '8': eight },
      cue: { toward: sContact, strikeAt: 0.5 },
      moves: [
        { ball: 'cue', to: sContact, at: 0.5, dur: 0.45, ease: 'slide' },
        { ball: '8', to: POCKETS.footTop, pocket: 'footTop', at: 0.95, dur: 0.7, ease: 'roll' },
      ],
      zones: [{ from: add(sContact, [-0.3, -0.3]), to: add(sContact, [0.3, 0.3]), tone: 'good', appearAt: 0.1 }],
      labels: [{ text: 'SHOT 1/10', at: add(sCb, [0, 0.45]), tone: 'gold', appearAt: 0.1 }],
    },
    {
      chapter: 'THE SERIES',
      headline: 'LESSON *04*. FIVE IS TOMORROW.',
      headlineTone: 'good',
      label: 'THE SERIES',
      caption: 'Lesson 4.',
      voice: 'That’s lesson four. Five is tomorrow.',
      seconds: 2.8,
      hold: 2.0,
      balls: {},
      card: {
        kind: 'series',
        title: 'RACKUP LESSONS',
        items: [
          { n: 2, name: 'WHERE THE WHITE GOES', state: 'done' },
          { n: 3, name: 'THROW', state: 'done' },
          { n: 4, name: 'SCRATCH ON THE 8', state: 'this' },
          { n: 5, name: '? ? ?', state: 'next' },
        ],
      },
    },
    {
      chapter: 'YOUR TURN',
      headline: '*LOSS* OR +BALL IN HAND?+ COMMENT IT.',
      label: 'YOUR TURN',
      caption: 'Loss or ball in hand?',
      voice: 'Your turn. Where you play, is it a loss or ball in hand? Comment it.',
      seconds: 3.5,
      shots: [shot.top([7, 1], 2.3)],
      balls: { '8': ob },
      ghosts: [{ at: POCKETS.footTop, tone: 'bad', appearAt: 0.2 }],
      labels: [
        { text: 'LOSS', at: [6.6, 0.5], tone: 'bad', appearAt: 0.6 },
        { text: 'BALL IN HAND', at: [5.6, 1.9], tone: 'good', appearAt: 1.2 },
      ],
    },
  ],
  endCard: FOLLOW_END,
};
