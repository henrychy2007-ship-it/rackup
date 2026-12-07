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
  {
    id: 'gold-platinum',
    title: 'Gold → Platinum',
    from: 'gold',
    to: 'platinum',
    weeks: 4,
    perWeek: 2,
    pitch: 'Rail shots, long draw and your first five-ball patterns. Two table days a week.',
    focus: ['Rail cuts', 'Long draw', 'Patterns', 'Test week'],
    sessions: [
      ['D16', 'D19', 'D17'],
      ['D19', 'D20', 'D18'],
      ['D20', 'D21', 'D16'],
      ['D21', 'D23', 'D19'],
      ['D17', 'D24', 'D20'],
      ['D18', 'D22', 'D21'],
      ['D23', 'D24', 'D19'],
      ['D16', 'D20', 'D18'],
    ],
  },
  {
    id: 'platinum-diamond',
    title: 'Platinum → Diamond',
    from: 'platinum',
    to: 'diamond',
    weeks: 4,
    perWeek: 2,
    pitch: 'Thin cuts, three-rail position and up-and-down patterns. Two table days a week.',
    focus: ['Thin cuts', 'Three rails', 'Patterns', 'Test week'],
    sessions: [
      ['D25', 'D21', 'D23'],
      ['D26', 'D27', 'D24'],
      ['D25', 'D27', 'D29'],
      ['D26', 'D28', 'D30'],
      ['D27', 'D29', 'D25'],
      ['D20', 'D30', 'D26'],
      ['D25', 'D29', 'D27'],
      ['D26', 'D30', 'D24'],
    ],
  },
  {
    id: 'diamond-master',
    title: 'Diamond → Master',
    from: 'diamond',
    to: 'master',
    weeks: 4,
    perWeek: 2,
    pitch: 'Power draw, long rail cuts and full-rack run-outs. Two table days a week.',
    focus: ['Long rail cuts', 'Power draw', 'Full racks', 'Test week'],
    sessions: [
      ['D31', 'D32', 'D30'],
      ['D33', 'D31', 'D35'],
      ['D32', 'D33', 'D36'],
      ['D31', 'D34', 'D35'],
      ['D32', 'D25', 'D36'],
      ['D33', 'D27', 'D35'],
      ['D31', 'D32', 'D36'],
      ['D33', 'D35', 'D36'],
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
