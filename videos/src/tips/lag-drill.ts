import { R, type Pt } from '../geo';
import type { Tip } from '../types';

// Lag drill: from the head string, up to the foot rail and back, stopping inside the first diamond.
const y = 2.3;
const start: Pt = [2, y];
const footRail: Pt = [8 - R, y];
const zone = { from: [R - 0.05, y - 0.55] as Pt, to: [1, y + 0.55] as Pt };
const lag = (at: number, stopX: number) => [
  { ball: 'cue' as const, to: footRail, at, dur: 1.0, ease: 'slide' as const },
  { ball: 'cue' as const, to: [stopX, y] as Pt, at: at + 1.0, dur: 1.6, ease: 'roll' as const },
];

export const lagDrill: Tip = {
  id: 'lag-drill',
  title: 'THE LAG DRILL',
  kicker: 'RACKUP SCORE IT · SILVER',
  tier: 'silver',
  hook: 'CAN YOU SCORE 6/10 ON THIS?',
  inlineCta: 'FREE DRILL SHEET · LINK IN BIO',
  steps: [
    {
      label: 'SCORE IT',
      caption: 'Up and back. Stop *inside the first diamond*. Most players come up *short*.',
      voice: 'Can you score six out of ten on this? Up and back, stop inside the first diamond. Most players come up short.',
      seconds: 5,
      balls: { cue: start },
      cue: { toward: footRail, strikeAt: 0.5 },
      moves: lag(0.5, 2.5),
      sfx: [{ kind: 'rail', at: 1.5 }],
      zones: [{ ...zone, tone: 'gold', label: '1 PT' }],
      labels: [{ text: 'SHORT', at: [2.5, y], tone: 'bad', appearAt: 3.2 }],
      result: { title: '0 POINTS', sub: 'Short by 1.5 diamonds', tone: 'bad', appearAt: 3.3 },
    },
    {
      label: 'SET UP',
      caption: 'Cue ball on the *head string*. One rail, *no touching* the head rail.',
      voice: 'Cue ball on the head string. One rail, and it can’t touch the head rail on the way back.',
      seconds: 4.5,
      balls: { cue: start },
      cue: { toward: footRail },
      guides: [
        { from: start, to: footRail, tone: 'cue', at: 0.3 },
        { from: footRail, to: [0.6, y], tone: 'cue', at: 0.8 },
      ],
      zones: [{ ...zone, tone: 'gold', label: '1 PT', appearAt: 1.2 }],
      contact: { x: 0, y: 0, tone: 'good', note: 'Center ball' },
      result: { title: '1 POINT', sub: 'Stop in the box', tone: 'gold', appearAt: 1.6 },
    },
    {
      label: 'THE SECRET',
      caption: 'Same *smooth stroke*. Let your *backswing length* set the speed.',
      voice: 'The secret is a smooth stroke every time. Change the length of your backswing, not how hard you hit.',
      seconds: 5,
      balls: { cue: start },
      cue: { toward: footRail, strikeAt: 0.5 },
      moves: lag(0.5, 0.55),
      sfx: [{ kind: 'rail', at: 1.5 }],
      zones: [{ ...zone, tone: 'good', label: '1 PT' }],
      labels: [{ text: 'IN', at: [0.6, y], tone: 'good', appearAt: 3.2 }],
      contact: { x: 0, y: 0, tone: 'good', note: 'Smooth, not hard' },
      result: { title: '1 POINT', sub: 'Backswing sets speed', tone: 'good', appearAt: 3.3 },
    },
    {
      label: 'YOUR SCORE',
      caption: 'Ten tries. *6 is Silver*, *8 is Gold*. Comment your score.',
      voice: 'Ten tries. Six is Silver, eight is Gold. Comment your score.',
      seconds: 4,
      balls: { cue: start },
      zones: [{ ...zone, tone: 'gold', label: '1 PT' }],
      result: { title: 'SCORE /10', sub: '6 Silver · 8 Gold', tone: 'gold', appearAt: 0.5 },
    },
  ],
  endCard: { headline: 'TRAIN WITH RACKUP', cta: 'WAITLIST IN BIO', seconds: 1.5 },
};
