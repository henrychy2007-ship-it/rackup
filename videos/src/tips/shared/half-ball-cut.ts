import { add, ghostBall, POCKETS, rot, scale, sub, tangentDir, unit, type Pt } from '../../geo';

/** A roughly half-ball cut into the top corner pocket, with where stun, follow and draw send the cue ball. */
export const pocket = POCKETS.footTop;
export const ob: Pt = [6.2, 1.4];
export const cb: Pt = [3.2, 1.9];
export const contact = ghostBall(ob, pocket);
export const obDir = unit(sub(pocket, ob));
export const aimDir = unit(sub(contact, cb));
export const tan = tangentDir(obDir, aimDir);
// +y is down the screen, so rotating the aim line toward the tangent is a positive angle here.
export const followDir = rot(aimDir, 30);
export const stunEnd = add(contact, scale(tan, 2.35));
export const followEnd = add(contact, scale(followDir, 1.55));
export const drawEnd = add(add(contact, scale(tan, 0.9)), [-0.6, 1.0]);

export const shot = (strikeAt: number) => ({
  cue: { toward: contact, strikeAt },
  objectMove: { ball: '1' as const, to: pocket, pocket: 'footTop' as const, at: strikeAt + 0.3, dur: 0.75, ease: 'roll' as const },
  cueToContact: { ball: 'cue' as const, to: contact, at: strikeAt, dur: 0.3 },
});
