import { along, ghostBall, POCKETS, type Pt } from '../geo';
import type { Tip } from '../types';

const pocket = POCKETS.footBottom;
const ob: Pt = [6, 3];
const cb = along(ob, pocket, -2.1);
const contact = ghostBall(ob, pocket);

export const stopShot: Tip = {
  id: 'stop-shot',
  title: 'THE STOP SHOT',
  kicker: 'RACKUP TIPS · BRONZE',
  tier: 'bronze',
  steps: [
    {
      label: 'THE PROBLEM',
      caption: 'Straight shot, and your *cue ball follows it in?*',
      voice: 'Straight shot and your cue ball follows it right in?',
      seconds: 3.4,
      balls: { cue: cb, '1': ob },
      cue: { toward: ob, strikeAt: 1.0 },
      moves: [
        { ball: 'cue', to: contact, at: 1.0, dur: 0.3 },
        { ball: '1', to: pocket, pocket: 'footBottom', at: 1.3, dur: 0.85, ease: 'roll' },
        { ball: 'cue', to: pocket, pocket: 'footBottom', at: 1.4, dur: 1.3, ease: 'roll' },
      ],
      contact: { x: 0, y: 0.6, tone: 'bad', note: 'Too high = roll' },
      result: { title: 'SCRATCH', sub: 'Ball in hand for them', tone: 'bad', appearAt: 2.6 },
    },
    {
      label: 'STEP 1: LINE IT UP',
      caption: 'Cue ball, object ball, pocket: *one straight line*.',
      voice: 'Line up the cue ball, the object ball and the pocket in one straight line.',
      seconds: 4,
      balls: { cue: cb, '1': ob },
      cue: { toward: ob },
      guides: [
        { from: cb, to: contact, tone: 'cue', at: 0.3 },
        { from: ob, to: pocket, tone: 'object', at: 0.8 },
      ],
      ghosts: [{ at: contact, tone: 'gold', appearAt: 1.3 }],
      contact: { x: 0, y: 0, tone: 'good', note: 'Start at center' },
      result: { title: 'STRAIGHT IN', sub: 'No cut angle at all', tone: 'gold', appearAt: 1.6 },
    },
    {
      label: 'STEP 2: CONTACT',
      caption: 'Hit *center*, or a hair *below*. No top spin.',
      voice: 'Hit center or just a hair below. No top spin.',
      seconds: 4,
      balls: { cue: cb, '1': ob },
      cue: { toward: ob },
      guides: [{ from: cb, to: contact, tone: 'cue', at: 0 }],
      contact: { x: 0, y: -0.18, from: { x: 0, y: 0.6 }, tone: 'good', note: 'A hair below center' },
      result: { title: 'NO ROLL', sub: 'It slides into the hit', tone: 'gold', appearAt: 1.5 },
    },
    {
      label: 'STEP 3: STROKE',
      caption: 'Smooth, *firm* stroke. The cue ball *stops dead*.',
      voice: 'Smooth firm stroke and the cue ball stops dead.',
      seconds: 5,
      balls: { cue: cb, '1': ob },
      cue: { toward: ob, strikeAt: 1.3 },
      moves: [
        { ball: 'cue', to: contact, at: 1.3, dur: 0.28 },
        { ball: '1', to: pocket, pocket: 'footBottom', at: 1.58, dur: 0.95, ease: 'roll' },
      ],
      labels: [{ text: 'STOP', at: contact, tone: 'good', appearAt: 1.75 }],
      contact: { x: 0, y: -0.18, tone: 'good', note: 'Firm and level' },
      result: { title: 'STOPPED DEAD', sub: 'Cue ball stays put', tone: 'good', appearAt: 2.1 },
    },
    {
      label: 'DRILL',
      caption: 'Pot *5 in a row* from each spot, then *move back*.',
      voice: 'Now pot five in a row from each spot and keep moving back.',
      seconds: 5.4,
      balls: { '1': ob },
      guides: [{ from: ob, to: pocket, tone: 'object', at: 0.1 }],
      ghosts: [
        { at: along(ob, pocket, -1.2), label: '1', tone: 'gold', appearAt: 0.4 },
        { at: along(ob, pocket, -2.3), label: '2', tone: 'gold', appearAt: 0.8 },
        { at: along(ob, pocket, -3.4), label: '3', tone: 'gold', appearAt: 1.2 },
      ],
      contact: { x: 0, y: -0.18, tone: 'good', note: 'Lower as you go back' },
      result: { title: '5 IN A ROW', sub: 'Cue ball can’t drift', tone: 'gold', appearAt: 1.7 },
    },
  ],
  endCard: {
    headline: 'TRAIN WITH RACKUP',
    sub: '36 drills from Bronze to Master.\nNew tip every day. Link in bio.',
    cta: 'JOIN THE WAITLIST',
    seconds: 4,
    voice: 'Train with RackUp. Waitlist link in bio.',
  },
};
