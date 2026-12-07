import { retestStatus } from '../retest';
import { buildHallPlan, skillsByWeakness, type PlanDrill } from '../sessionPlan';
import { consecutiveWeeks, prevWeek, weekOfDay, weekStatus } from '../weekly';

const LIB: PlanDrill[] = [
  { id: 'D01', number: 1, tag: 'potting' },
  { id: 'D02', number: 2, tag: 'potting' },
  { id: 'D03', number: 3, tag: 'potting' },
  { id: 'D04', number: 4, tag: 'speed' },
  { id: 'D05', number: 5, tag: 'speed' },
  { id: 'D06', number: 6, tag: 'cueBall' },
  { id: 'D07', number: 7, tag: 'cueBall' },
  { id: 'D08', number: 8, tag: 'bank' },
];

describe('buildHallPlan', () => {
  it('targets weakest, second-weakest, then the stalest drill', () => {
    const plan = buildHallPlan({ potting: 80, speed: 40, cueBall: 60 }, LIB, {});
    expect(plan).toEqual([
      { drillId: 'D04', reason: 'weakest', skill: 'speed' },
      { drillId: 'D06', reason: 'second', skill: 'cueBall' },
      { drillId: 'D01', reason: 'stale' },
    ]);
  });

  it('picks the least recently practiced drill within a skill', () => {
    const plan = buildHallPlan({ potting: 80, speed: 40, cueBall: 60 }, LIB, { D04: 100, D06: 100 });
    expect(plan.map((s) => s.drillId).slice(0, 2)).toEqual(['D05', 'D07']);
  });

  it('third slot reaches the Bank drill when it is the stalest', () => {
    const last = { D01: 5, D02: 6, D03: 7, D04: 8, D05: 9, D06: 10, D07: 11 };
    expect(buildHallPlan({ potting: 80, speed: 40, cueBall: 60 }, LIB, last)[2]).toEqual({ drillId: 'D08', reason: 'stale' });
  });

  it('never repeats a drill and always returns 3', () => {
    for (const skills of [
      { potting: 0, speed: 0, cueBall: 0 },
      { potting: 100, speed: 0, cueBall: 50 },
    ]) {
      const ids = buildHallPlan(skills, LIB, {}).map((s) => s.drillId);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
    }
  });

  it('is deterministic for the same inputs (no date dependence)', () => {
    const a = buildHallPlan({ potting: 55, speed: 55, cueBall: 70 }, LIB, { D01: 3 });
    const b = buildHallPlan({ potting: 55, speed: 55, cueBall: 70 }, [...LIB].reverse(), { D01: 3 });
    expect(a).toEqual(b);
  });

  it('rotates tied skills: the one practiced longest ago goes first', () => {
    const tie = { potting: 50, speed: 50, cueBall: 90 };
    expect(skillsByWeakness(tie, LIB, {})).toEqual(['potting', 'speed', 'cueBall']);
    expect(skillsByWeakness(tie, LIB, { D01: 200 })).toEqual(['speed', 'potting', 'cueBall']);
    expect(skillsByWeakness(tie, LIB, { D01: 200, D04: 300 })).toEqual(['potting', 'speed', 'cueBall']);
  });

  it('completing a session changes the next plan', () => {
    const skills = { potting: 50, speed: 60, cueBall: 70 };
    const first = buildHallPlan(skills, LIB, {});
    const last = Object.fromEntries(first.map((s) => [s.drillId, 1000]));
    const next = buildHallPlan(skills, LIB, last);
    expect(next.map((s) => s.drillId)).not.toEqual(first.map((s) => s.drillId));
    expect(next[0]).toMatchObject({ reason: 'weakest', skill: 'potting' });
  });
});

describe('weekly flame', () => {
  it('lights at the 2nd distinct table day, not the 2nd session on one day', () => {
    expect(weekStatus(['2026-12-07', '2026-12-07'], '2026-12-08')).toEqual({ week: '2026-W50', tableDays: 1, lit: false });
    expect(weekStatus(['2026-12-07', '2026-12-09'], '2026-12-09')).toMatchObject({ tableDays: 2, lit: true });
  });

  it('only counts the current ISO week', () => {
    expect(weekStatus(['2026-12-06', '2026-12-07'], '2026-12-07')).toMatchObject({ tableDays: 1, lit: false });
  });

  it('steps back across the year boundary', () => {
    expect(weekOfDay('2027-01-04')).toBe('2027-W01');
    expect(prevWeek('2027-W01')).toBe('2026-W53');
    expect(prevWeek('2026-W01')).toBe('2025-W52');
    expect(prevWeek('2026-W50')).toBe('2026-W49');
  });

  it('counts consecutive weeks and never resets on a quiet current week', () => {
    const days = ['2026-12-22', '2026-12-29', '2027-01-05']; // W52, W53, W01
    expect(consecutiveWeeks(days, '2027-01-06')).toBe(3);
    expect(consecutiveWeeks(days, '2027-01-12')).toBe(3); // W02 empty so far: still 3
    expect(consecutiveWeeks(days, '2027-01-19')).toBe(0); // a whole week was missed
    expect(consecutiveWeeks([], '2027-01-19')).toBe(0);
  });
});

describe('retestStatus', () => {
  it('first test is open; then locked until 2 hall sessions', () => {
    expect(retestStatus({ hasRating: false, hallSessionsSinceTest: 0, testInProgress: false })).toEqual({ state: 'first' });
    expect(retestStatus({ hasRating: true, hallSessionsSinceTest: 0, testInProgress: false })).toEqual({ state: 'locked', completed: 0, required: 2 });
    expect(retestStatus({ hasRating: true, hallSessionsSinceTest: 1, testInProgress: false })).toEqual({ state: 'locked', completed: 1, required: 2 });
    expect(retestStatus({ hasRating: true, hallSessionsSinceTest: 2, testInProgress: false })).toEqual({ state: 'unlocked' });
  });

  it('an unfinished test can always be resumed', () => {
    expect(retestStatus({ hasRating: true, hallSessionsSinceTest: 0, testInProgress: true })).toEqual({ state: 'resume' });
  });
});
