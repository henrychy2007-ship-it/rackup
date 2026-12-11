import { add, ghostBall, POCKETS, R, rot, scale, sub, toRail, unit, type Pt } from '../geo';
import type { Shot, Tip } from '../types';
import { FOLLOW_END } from './shared/brand';

/**
 * Lesson 3: cut-induced throw. A slow cut into the top corner misses thick because the balls grip at contact
 * and the cue ball drags the object ball along its own line.
 */
const pocket = POCKETS.footTop;
const ob: Pt = [5.6, 1.3];
const cb: Pt = [3.15, 0.6];
const contact = ghostBall(ob, pocket);
const aimDir = unit(sub(contact, cb));
const obDir = unit(sub(pocket, ob));
const cross = aimDir[0] * obDir[1] - aimDir[1] * obDir[0];
const sgn = cross < 0 ? 1 : -1;
// Exaggerated so it reads on a phone.
const thrownDir = rot(obDir, 7 * sgn);
const thrownEnd = toRail(ob, thrownDir);
const firmDir = rot(obDir, 2.5 * sgn);
const firmEnd = toRail(ob, firmDir);
// A touch thinner: the ghost ball moved a hair further round the object ball, away from the throw.
const thinGhost = add(ob, scale(rot(obDir, -4 * sgn), -2 * R));
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const cueAfter = (at: number) => ({ ball: 'cue' as const, to: add(contact, scale(rot(aimDir, 62 * -sgn), 0.5)), at, dur: 0.9, ease: 'roll' as const });

const shot = {
  pov: (scale = 2.2): Shot => ({ at: 0, view: 'low', focus: cb, look: contact, scale, shooter: true, height: 0.64 }),
  top: (focus: Pt, scale = 1): Shot => ({ at: 0, view: 'top', focus, scale }),
  low: (focus: Pt, look: Pt, scale = 2.2): Shot => ({ at: 0, view: 'low', focus, look, scale }),
};

export const throwTip: Tip = {
  id: 'throw',
  title: 'THROW',
  kicker: 'RACKUP LESSONS · GOLD',
  tier: 'gold',
  lesson: 3,
  hook: 'YOUR AIM IS PERFECT. IT STILL MISSES.',
  steps: [
    {
      chapter: 'THE PROBLEM',
      headline: 'YOUR AIM IS *PERFECT*.',
      headlineTone: 'good',
      label: 'THE PROBLEM',
      caption: 'Slow cut. Your aim is perfect.',
      voice: 'Slow cut shot. Your aim is perfect.',
      seconds: 2.5,
      shots: [shot.pov()],
      balls: { cue: cb, '1': ob },
      cue: { toward: contact },
      guides: [{ from: cb, to: contact, tone: 'good', at: 0.3 }],
      ghosts: [{ at: contact, tone: 'good', appearAt: 0.6 }],
      labels: [{ text: 'AIM: PERFECT', at: contact, tone: 'good', appearAt: 0.8 }],
    },
    {
      chapter: 'THE PROBLEM',
      headline: 'AND IT STILL MISSES *THICK*.',
      label: 'THE PROBLEM',
      caption: 'And it still misses thick.',
      voice: 'And it still rattles the jaw. Thick.',
      seconds: 3,
      balls: { cue: cb, '1': ob },
      cue: { toward: contact, strikeAt: 0.25 },
      moves: [{ ball: 'cue', to: contact, at: 0.25, dur: 0.6 }, { ball: '1', to: thrownEnd, at: 0.85, dur: 0.9, ease: 'roll' }, cueAfter(0.85)],
      sfx: [{ kind: 'rail', at: 1.7 }],
      ghosts: [{ at: thrownEnd, label: '✕', tone: 'bad', appearAt: 1.75 }],
    },
    {
      chapter: 'THE PROBLEM · REPLAY',
      headline: 'YOUR AIM WAS NEVER *THE PROBLEM*.',
      label: 'REPLAY',
      caption: 'Your aim was never the problem.',
      voice: 'Watch it again. Your aim was never the problem.',
      seconds: 3,
      shots: [shot.top(mid(ob, pocket), 1.7)],
      balls: { cue: contact, '1': ob },
      guides: [
        { from: ob, to: pocket, tone: 'good', at: 0.2 },
        { from: ob, to: thrownEnd, tone: 'bad', dashed: false, at: 0.9 },
      ],
      labels: [
        { text: 'AIMED', at: add(ob, scale(obDir, 1.2)), tone: 'good', appearAt: 0.5 },
        { text: 'WENT', at: add(ob, scale(thrownDir, 0.7)), tone: 'bad', appearAt: 1.2 },
      ],
    },
    {
      chapter: 'THE PROOF',
      headline: 'FILMED AT *HIGH SPEED*.',
      label: 'THE PROOF',
      caption: 'Dr. Dave filmed it at high speed.',
      voice: 'Doctor Dave Alciatore at Colorado State filmed this with a high-speed camera.',
      seconds: 3.5,
      shots: [shot.low(add(contact, scale(aimDir, -0.15)), ob, 3.4)],
      balls: { cue: add(contact, scale(aimDir, -0.12)), '1': ob },
      source: { title: 'HIGH-SPEED VIDEO RESEARCH', url: 'billiards.colostate.edu', appearAt: 0.6 },
    },
    {
      chapter: 'THE PROOF',
      headline: 'THE BALLS *GRIP* FOR A SPLIT SECOND.',
      label: 'THE PROOF',
      caption: 'The balls grip for a split second.',
      voice: 'At contact the balls grip for a split second, and the cue ball drags the object ball with it.',
      seconds: 4,
      balls: { cue: contact, '1': ob },
      guides: [
        { from: ob, to: add(ob, scale(obDir, 1.6)), tone: 'cue', at: 0.3 },
        { from: ob, to: add(ob, scale(thrownDir, 1.6)), tone: 'bad', dashed: false, at: 1.4 },
      ],
      labels: [
        { text: 'GRIP', at: mid(contact, ob), tone: 'bad', appearAt: 0.8 },
        { text: 'DRAGGED', at: add(ob, scale(thrownDir, 1.3)), tone: 'bad', appearAt: 1.9 },
      ],
    },
    {
      chapter: 'THE PROOF',
      headline: 'SLOW SHOTS GET DRAGGED *THE MOST*.',
      label: 'THE PROOF',
      caption: 'Slow shots get dragged the most.',
      voice: 'On a slow cut it can be several degrees. That’s the jaw, not the pocket.',
      seconds: 3.5,
      shots: [shot.top(mid(ob, pocket), 1.7)],
      balls: { '1': ob },
      guides: [
        { from: ob, to: pocket, tone: 'good', at: 0.2 },
        { from: ob, to: thrownEnd, tone: 'bad', dashed: false, at: 0.6 },
      ],
      ghosts: [{ at: thrownEnd, label: '✕', tone: 'bad', appearAt: 1.0 }],
      labels: [{ text: 'JAW', at: thrownEnd, tone: 'bad', appearAt: 1.2 }],
    },
    {
      chapter: 'THE NAME',
      headline: 'IT’S CALLED *THROW*.',
      label: 'THE NAME',
      caption: 'It’s called throw.',
      voice: 'It’s called throw. Cut-induced throw.',
      seconds: 2.5,
      hold: 2.2,
      balls: {},
      card: { kind: 'word', small: 'IT’S CALLED', big: 'THROW', sub: 'GRIP  ·  DRAG  ·  MISS THICK' },
    },
    {
      chapter: 'THE FIX 01/03',
      headline: 'ONE. AIM A TOUCH *THINNER*.',
      headlineTone: 'good',
      label: 'FIX 1',
      caption: 'Aim a touch thinner.',
      voice: 'Fix one. Aim a touch thinner than the ghost ball.',
      seconds: 3.5,
      shots: [shot.top(contact, 2.6)],
      balls: { cue: cb, '1': ob },
      ghosts: [
        { at: contact, label: 'G', tone: 'neutral', appearAt: 0.3 },
        { at: thinGhost, tone: 'good', appearAt: 1.0 },
      ],
      labels: [
        { text: 'GHOST BALL', at: add(contact, [-0.2, 0.55]), tone: 'neutral', appearAt: 0.5 },
        { text: 'A TOUCH THIN', at: add(thinGhost, [0.1, -0.35]), tone: 'good', appearAt: 1.2 },
      ],
      card: { kind: 'number', n: '01' },
    },
    {
      chapter: 'THE FIX 02/03',
      headline: 'TWO. HIT IT *FIRMER*.',
      headlineTone: 'good',
      label: 'FIX 2',
      caption: 'Hit it firmer.',
      voice: 'Fix two. Hit it firmer. Slow shots throw the most.',
      seconds: 3.5,
      shots: [shot.top(mid(ob, pocket), 1.7)],
      balls: { '1': ob },
      guides: [
        { from: ob, to: thrownEnd, tone: 'bad', dashed: false, at: 0.3 },
        { from: ob, to: firmEnd, tone: 'good', dashed: false, at: 1.0 },
      ],
      labels: [
        { text: 'SLOW', at: add(ob, scale(thrownDir, 1.0)), tone: 'bad', appearAt: 0.5 },
        { text: 'FIRM', at: add(ob, scale(firmDir, 1.7)), tone: 'good', appearAt: 1.2 },
      ],
      card: { kind: 'number', n: '02' },
    },
    {
      chapter: 'THE FIX 03/03',
      headline: 'THREE. *ROLL* THE CUE BALL.',
      headlineTone: 'good',
      label: 'FIX 3',
      caption: 'Roll the cue ball.',
      voice: 'Fix three. Roll the cue ball. Follow throws less than stun.',
      seconds: 3.5,
      shots: [shot.pov(2.6)],
      balls: { cue: cb, '1': ob },
      cue: { toward: contact },
      labels: [{ text: 'FOLLOW = LESS THROW', at: add(cb, scale(aimDir, 0.9)), tone: 'good', appearAt: 0.8 }],
      card: { kind: 'number', n: '03' },
    },
    {
      chapter: 'THE MISTAKE',
      headline: 'DON’T CHANGE YOUR AIM *EVERY SHOT*.',
      label: 'THE MISTAKE',
      caption: 'Don’t change your aim every shot.',
      voice: 'The mistake? Blaming your aim, and changing it every single shot.',
      seconds: 3.5,
      shots: [shot.top(mid(cb, ob), 1.4)],
      balls: { cue: cb, '1': ob },
      guides: [
        { from: cb, to: add(cb, scale(rot(aimDir, 3), 2.3)), tone: 'bad', at: 0.2 },
        { from: cb, to: add(cb, scale(rot(aimDir, -4), 2.3)), tone: 'bad', at: 0.8 },
        { from: cb, to: add(cb, scale(rot(aimDir, 1.5), 2.3)), tone: 'bad', at: 1.4 },
      ],
      labels: [
        { text: 'SHOT 2', at: add(cb, scale(rot(aimDir, 3), 2.3)), tone: 'bad', appearAt: 0.4 },
        { text: 'SHOT 6', at: add(cb, scale(rot(aimDir, -4), 2.0)), tone: 'bad', appearAt: 1.0 },
      ],
    },
    {
      chapter: 'RACKUP DRILL · GOLD',
      headline: '10 SLOW CUTS. HOW MANY *DROP*?',
      headlineTone: 'good',
      label: 'RACKUP DRILL',
      caption: '10 slow cuts. How many drop?',
      voice: 'Score it RackUp style. Ten slow cuts, aim a touch thin. How many drop clean?',
      seconds: 4,
      shots: [shot.pov(2.0)],
      balls: { cue: cb, '1': ob },
      cue: { toward: contact, strikeAt: 0.8 },
      moves: [
        { ball: 'cue', to: contact, at: 0.8, dur: 0.55 },
        { ball: '1', to: pocket, pocket: 'footTop', at: 1.35, dur: 0.9, ease: 'roll' },
        cueAfter(1.35),
      ],
      labels: [{ text: 'SHOT 1/10', at: add(cb, [0, 0.5]), tone: 'gold', appearAt: 0.1 }],
    },
    {
      chapter: 'THE SERIES',
      headline: 'LESSON *03* OF THE SERIES.',
      headlineTone: 'good',
      label: 'THE SERIES',
      caption: 'Lesson 3.',
      voice: 'That’s lesson three. Lesson four drops tomorrow.',
      seconds: 2.8,
      hold: 2.4,
      balls: {},
      card: {
        kind: 'series',
        title: 'RACKUP LESSONS',
        items: [
          { n: 1, name: 'THE 90/30 RULE', state: 'done' },
          { n: 2, name: 'WHERE THE WHITE GOES', state: 'done' },
          { n: 3, name: 'THROW', state: 'this' },
          { n: 4, name: '? ? ?', state: 'next' },
        ],
      },
    },
    {
      chapter: 'YOUR TURN',
      headline: 'DO YOU MISS *THICK* OR THIN?',
      label: 'YOUR TURN',
      caption: 'Thick or thin?',
      voice: 'Your turn. Do your slow cuts miss thick, or thin? Comment it.',
      seconds: 3.5,
      shots: [shot.top(mid(ob, pocket), 1.7)],
      balls: { '1': ob },
      guides: [
        { from: ob, to: thrownEnd, tone: 'bad', at: 0.2 },
        { from: ob, to: toRail(ob, rot(obDir, -7 * sgn)), tone: 'cue', at: 0.2 },
      ],
      labels: [
        { text: 'THICK', at: add(ob, scale(thrownDir, 1.0)), tone: 'bad', appearAt: 0.6 },
        { text: 'THIN', at: add(ob, scale(rot(obDir, -7 * sgn), 1.3)), tone: 'neutral', appearAt: 1.0 },
      ],
    },
  ],
  endCard: FOLLOW_END,
};
