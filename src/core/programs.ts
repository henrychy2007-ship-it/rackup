import type { TierId } from './types';

// Structured multi-week programs: the main Pro payoff. Each session is a fixed 3-drill block,
// so a program session runs through the same hall-session flow as the adaptive planner.

export interface Program {
  id: string;
  title: string;
  from: TierId;
  to: TierId;
  weeks: number;
  perWeek: number;
  pitch: string;
  /** Week focus lines shown on the program card. */
  focus: string[];
  /** One entry per session, in order: exactly 3 drill ids. */
  sessions: [string, string, string][];
}

export const PROGRAMS: readonly Program[] = [
  {
    id: 'bronze-silver',
    title: 'Bronze → Silver',
    from: 'bronze',
    to: 'silver',
    weeks: 4,
    perWeek: 2,
    pitch: 'Build a straight stroke and a reliable stop shot. Two table days a week, about 40 minutes each.',
    focus: ['Straight stroke', 'Stop the cue ball', 'Medium cuts', 'Test week'],
    sessions: [
      ['D01', 'D04', 'D02'],
      ['D01', 'D04', 'D06'],
      ['D01', 'D05', 'D04'],
      ['D02', 'D04', 'D07'],
      ['D02', 'D03', 'D04'],
      ['D02', 'D06', 'D05'],
      ['D02', 'D04', 'D06'],
      ['D03', 'D05', 'D07'],
    ],
  },
  {
    id: 'silver-gold',
    title: 'Silver → Gold',
    from: 'silver',
    to: 'gold',
    weeks: 4,
    perWeek: 2,
    pitch: 'Control distance with draw and follow, then add long pots and the first bank. Two table days a week.',
    focus: ['Draw distance', 'Follow and stun', 'Long pots', 'Test week'],
    sessions: [
      ['D05', 'D02', 'D04'],
      ['D05', 'D06', 'D03'],
      ['D06', 'D07', 'D02'],
      ['D07', 'D05', 'D08'],
      ['D03', 'D06', 'D05'],
      ['D03', 'D07', 'D08'],
      ['D02', 'D05', 'D06'],
      ['D03', 'D04', 'D07'],
    ],
  },
];

export interface ProgramProgress {
  programId: string;
  /** Sessions finished in this program. */
  done: number;
}

export function programStatus(p: Program, done: number) {
  const total = p.sessions.length;
  const next = done < total ? p.sessions[done]! : null;
  return {
    total,
    done: Math.min(done, total),
    week: Math.min(Math.floor(done / p.perWeek) + 1, p.weeks),
    complete: done >= total,
    next,
  };
}

/** Recommend the program that starts at the player's rated tier (or the first one). */
export function recommendedProgram(tier: TierId | null): Program {
  return PROGRAMS.find((p) => p.from === tier) ?? (tier && tier !== 'bronze' ? PROGRAMS[PROGRAMS.length - 1]! : PROGRAMS[0]!);
}
