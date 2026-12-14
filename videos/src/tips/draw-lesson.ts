import { add, ghostBall, POCKETS, scale, sub, unit, type Pt } from '../geo';
import type { Shot, Tip } from '../types';
import { FOLLOW_END } from './shared/brand';

/**
 * Lesson 4: why your draw dies. Backspin wears off as the cue ball slides across the cloth, so distance,
 * cue speed and a full follow-through decide how much draw is left at contact.
 */
const pocket = POCKETS.footTop;
const ob: Pt = [6.4, 1.25];
const dir = unit(sub(pocket, ob));
const contact = ghostBall(ob, pocket);
const near = add(contact, scale(dir, -1.4));
const far = add(contact, scale(dir, -3.6));
const back = (d: number) => add(contact, scale(dir, -d));
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Cue ball slides into the object ball, then draws back `d` diamonds. */
const drawShot = (from: Pt, strike: number, d: number) => [
  { ball: 'cue' as const, to: contact, at: strike, dur: from === far ? 0.7 : 0.35, ease: 'slide' as const },
  { ball: '1' as const, to: pocket, pocket: 'footTop' as const, at: strike + (from === far ? 0.7 : 0.35), dur: 0.7, ease: 'roll' as const },
  { ball: 'cue' as const, to: back(d), at: strike + (from === far ? 0.75 : 0.4), dur: 0.5 + d * 0.35, ease: 'roll' as const },
];

const shot = {
  pov: (focus: Pt, scale = 2.2): Shot => ({ at: 0, view: 'low', focus, look: ob, scale, shooter: true, height: 0.66, tilt: 72 }),
  top: (focus: Pt, scale = 2.3): Shot => ({ at: 0, view: 'top', focus, scale }),
};

export const drawLesson: Tip = {
  id: 'draw-lesson',
  title: 'WHY YOUR DRAW DIES',
  kicker: 'RACKUP LESSONS · SILVER',
  tier: 'silver',
  lesson: 4,
  hook: 'YOU HIT LOW. IT DIES.',
  steps: [
    {
      chapter: 'THE PROBLEM',
      headline: 'YOU HIT LOW. IT *DIES*.',
      label: 'THE PROBLEM',
      caption: 'You hit low. It dies.',
      voice: 'You hit low for draw, and the cue ball just dies.',
      seconds: 3.5,
      shots: [shot.pov(far, 2.8)],
      balls: { cue: far, '1': ob },
      cue: { toward: contact, strikeAt: 0.5 },
      moves: drawShot(far, 0.5, 0.15),
      labels: [{ text: 'NO DRAW', at: back(0.15), tone: 'bad', appearAt: 2.0 }],
    },
    {
      chapter: 'THE PROBLEM',
      headline: 'IT’S NOT YOUR *SPIN*.',
      label: 'THE PROBLEM',
      caption: 'It’s not your spin.',
      voice: 'So you hit lower, harder. It still dies. It’s not your spin.',
      seconds: 3.5,
      balls: { cue: far, '1': ob },
      cue: { toward: contact, strikeAt: 0.4 },
      moves: drawShot(far, 0.4, 0.1),
    },
    {
      chapter: 'THE PROOF',
      headline: 'THE CLOTH *EATS* BACKSPIN.',
      label: 'THE PROOF',
      caption: 'The cloth eats backspin.',
      voice: 'Every inch the cue ball slides, the cloth rubs backspin off it.',
      seconds: 3.8,
      shots: [shot.top(mid(far, contact), 2.3)],
      balls: { cue: far, '1': ob },
      guides: [{ from: far, to: contact, tone: 'cue', at: 0.2 }],
      labels: [
        { text: 'SPIN 100%', at: add(far, scale(dir, 0.3)), tone: 'good', appearAt: 0.4 },
        { text: 'SPIN 30%', at: add(contact, scale(dir, -0.35)), tone: 'bad', appearAt: 1.4 },
      ],
    },
    {
      chapter: 'THE PROOF',
      headline: 'TOO FAR AWAY = *NO DRAW* LEFT.',
      label: 'THE PROOF',
      caption: 'Too far = no draw left.',
      voice: 'From far away, most of your draw is gone before it even gets there.',
      seconds: 3.8,
      balls: { cue: far, '1': ob },
      moves: drawShot(far, 0.2, 0.15),
      labels: [{ text: 'GONE', at: mid(far, contact), tone: 'bad', appearAt: 0.6 }],
    },
    {
      chapter: 'THE FIX 01/03',
      headline: 'ONE. *LOW*, BUT NOT THE EDGE.',
      headlineTone: 'good',
      label: 'FIX 1',
      caption: 'Low, but not the edge.',
      voice: 'One. Hit low, but stay inside the miscue limit.',
      seconds: 3.2,
      shots: [shot.pov(near, 3.0)],
      balls: { cue: near, '1': ob },
      cue: { toward: contact },
      labels: [{ text: '1–2 TIPS BELOW CENTER', at: add(near, scale(dir, 0.45)), tone: 'good', appearAt: 0.6 }],
      card: { kind: 'number', n: '01' },
    },
    {
      chapter: 'THE FIX 02/03',
      headline: 'TWO. *SPEED* KEEPS THE SPIN.',
      headlineTone: 'good',
      label: 'FIX 2',
      caption: 'Speed keeps the spin.',
      voice: 'Two. Cue speed, not muscle. A quicker stroke gets the spin there alive.',
      seconds: 3.8,
      shots: [shot.top(mid(near, contact), 2.4)],
      balls: { cue: near, '1': ob },
      cue: { toward: contact, strikeAt: 0.4 },
      moves: drawShot(near, 0.4, 1.6),
      labels: [{ text: 'DRAW', at: back(1.6), tone: 'good', appearAt: 1.6 }],
      card: { kind: 'number', n: '02' },
    },
    {
      chapter: 'THE FIX 03/03',
      headline: 'THREE. *FOLLOW THROUGH*.',
      headlineTone: 'good',
      label: 'FIX 3',
      caption: 'Follow through.',
      voice: 'Three. Follow through. Let the cue keep going after contact.',
      seconds: 3.5,
      shots: [shot.pov(near, 2.4)],
      balls: { cue: near, '1': ob },
      cue: { toward: contact, strikeAt: 0.5 },
      moves: drawShot(near, 0.5, 1.8),
      card: { kind: 'number', n: '03' },
    },
    {
      chapter: 'THE MISTAKE',
      headline: 'DON’T *JAB* AT IT.',
      label: 'THE MISTAKE',
      caption: 'Don’t jab at it.',
      voice: 'The mistake? A short jab. It feels powerful, and it kills the draw.',
      seconds: 3.5,
      balls: { cue: near, '1': ob },
      cue: { toward: contact, strikeAt: 0.4 },
      moves: drawShot(near, 0.4, 0.3),
      labels: [{ text: 'JAB = DEAD', at: back(0.3), tone: 'bad', appearAt: 1.4 }],
    },
    {
      chapter: 'RACKUP DRILL · SILVER',
      headline: 'DRAW LADDER. HOW FAR CAN *YOU* GO?',
      headlineTone: 'good',
      label: 'RACKUP DRILL',
      caption: 'Draw ladder.',
      voice: 'RackUp drill. The draw ladder. Draw back to one diamond, then two, then three. How far can you go?',
      seconds: 4.5,
      shots: [shot.top(mid(back(2), contact), 2.2)],
      balls: { cue: near, '1': ob },
      cue: { toward: contact, strikeAt: 0.6 },
      moves: drawShot(near, 0.6, 2.0),
      zones: [1, 2, 3].map((d, i) => ({ from: add(back(d), [-0.28, -0.28]) as Pt, to: add(back(d), [0.28, 0.28]) as Pt, tone: 'good' as const, appearAt: 0.2 + i * 0.25, label: `${d}` })),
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
          { n: 4, name: 'WHY YOUR DRAW DIES', state: 'this' },
          { n: 5, name: '? ? ?', state: 'next' },
        ],
      },
    },
    {
      chapter: 'YOUR TURN',
      headline: 'HOW MANY *DIAMONDS* CAN YOU DRAW?',
      label: 'YOUR TURN',
      caption: 'How many diamonds?',
      voice: 'Your turn. How many diamonds can you draw it? Comment it.',
      seconds: 3.5,
      balls: { '1': ob },
      zones: [1, 2, 3].map((d) => ({ from: add(back(d), [-0.28, -0.28]) as Pt, to: add(back(d), [0.28, 0.28]) as Pt, tone: 'gold' as const, appearAt: 0.2, label: `${d}` })),
    },
  ],
  endCard: FOLLOW_END,
};
