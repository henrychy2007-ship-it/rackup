import { callItHalfBall } from './call-it-half-ball';
import { drawDies } from './draw-dies';
import { lagDrill } from './lag-drill';
import { leaveAnAngle } from './leave-an-angle';
import { ninetyThirty } from './ninety-thirty';
import { rulesScratch8 } from './rules-scratch-8';
import { squirt } from './squirt';
import { drawLesson } from './draw-lesson';
import { stopShot } from './stop-shot';
import { throwTip } from './throw';
import type { Tip } from '../types';

/** Add a tip file, list it here, render with: npm run render -- <id> */
export const tips: Tip[] = [ninetyThirty, callItHalfBall, throwTip, rulesScratch8, drawLesson, squirt, leaveAnAngle, lagDrill, drawDies, stopShot];
