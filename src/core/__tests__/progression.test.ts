import raw from '../../content/drills.v1.json';
import { validateLibrary } from '../drills';
import { achievements, drillBests, levelFor, sessionXp, skillForm, stars, totals, weeklyQuests, type SessionLog } from '../progression';
import { PROGRAMS, programStatus, recommendedProgram } from '../programs';
import { bestTierOf, CLOTHS, nextReward, packUnlocked, rewardsBetween, TITLES } from '../rewards';

const lib = validateLibrary(raw);
const defs = new Map(lib.drills.map((d) => [d.id, d]));
const LABELS = { potting: 'Potting', speed: 'Speed', cueBall: 'Cue ball', bank: 'Bank' };
const ten = <T>(v: T) => Array(10).fill(v) as T[];

const practice = (id: string, day: string, endedAt: number, drills: SessionLog['drills']): SessionLog => ({
  id,
  kind: 'practice',
  localDay: day,
  endedAt,
  drills,
});

describe('progression', () => {
  it('levels need more XP each time', () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, needed: 150 });
    expect(levelFor(149).level).toBe(1);
    expect(levelFor(150)).toEqual({ level: 2, into: 0, needed: 300 });
    expect(levelFor(450).level).toBe(3);
  });

  it('stars at 50 / 70 / 90', () => {
    expect([stars(null), stars(49), stars(50), stars(70), stars(90)]).toEqual([0, 0, 1, 2, 3]);
  });

  it('session XP counts shots, stars and the completion bonus', () => {
    const s = practice('a', '2026-12-07', 1, { D01: ten('make') });
    expect(sessionXp(s, defs)).toBe(50 + 100 + 3 * 25);
  });

  it('form is the mean of the last 5 drill scores for a skill', () => {
    const logs = [70, 80, 90, 100, 60, 50].map((sc, i) =>
      practice(`s${i}`, '2026-12-07', i, { D04: [...Array(sc / 10).fill('in'), ...Array(10 - sc / 10).fill('out')] }),
    );
    expect(skillForm(logs, 'speed', defs)).toMatchObject({ score: 76, tier: 'platinum' });
    expect(skillForm(logs, 'potting', defs)).toBeNull();
  });

  it('quests and achievements read the log', () => {
    const logs = [
      practice('a', '2026-12-07', 1, { D04: ten('in') }),
      practice('b', '2026-12-08', 2, { D01: ten('make') }),
    ];
    const q = weeklyQuests(logs, '2026-12-09', 'speed', defs, LABELS);
    expect(q.map((x) => [x.id, x.done])).toEqual([
      ['table-days', true],
      ['shots', false],
      ['weak-70', true],
    ]);
    const a = achievements(logs, defs, 'gold', '2026-12-09');
    expect(a.find((x) => x.id === 'three-star')?.unlocked).toBe(true);
    expect(a.find((x) => x.id === 'gold')?.unlocked).toBe(true);
    expect(a.find((x) => x.id === 'diamond')?.unlocked).toBe(false);
    expect(drillBests(logs, defs).D04).toEqual({ best: 100, stars: 3, plays: 1 });
    expect(totals(logs, defs, '2026-12-09')).toMatchObject({ shots: 20, sessions: 2, tableDays: 2 });
  });
});

describe('programs', () => {
  it('only reference real drills, 3 distinct per session, weeks x perWeek sessions', () => {
    for (const p of PROGRAMS) {
      expect(p.sessions).toHaveLength(p.weeks * p.perWeek);
      for (const s of p.sessions) {
        expect(new Set(s).size).toBe(3);
        for (const id of s) expect(defs.has(id)).toBe(true);
      }
    }
  });

  it('tracks week and next session', () => {
    const p = PROGRAMS[0]!;
    expect(programStatus(p, 0)).toMatchObject({ week: 1, next: p.sessions[0], complete: false });
    expect(programStatus(p, 3)).toMatchObject({ week: 2 });
    expect(programStatus(p, 8)).toMatchObject({ complete: true, next: null, week: 4 });
  });

  it('recommends by tier', () => {
    expect(recommendedProgram(null).id).toBe('bronze-silver');
    expect(recommendedProgram('silver').id).toBe('silver-gold');
    expect(recommendedProgram('diamond').id).toBe('diamond-master');
    expect(recommendedProgram('master').id).toBe('diamond-master');
  });
});


describe('rewards', () => {
  it('opens harder packs by level or by rank', () => {
    expect(packUnlocked('silver', 1, null)).toBe(true);
    expect(packUnlocked('gold', 2, null)).toBe(false);
    expect(packUnlocked('gold', 3, null)).toBe(true);
    expect(packUnlocked('gold', 1, 'silver')).toBe(true);
    expect(packUnlocked('master', 14, 'platinum')).toBe(false);
    expect(packUnlocked('master', 14, 'diamond')).toBe(true);
  });

  it('always has a next reward to chase until the top', () => {
    expect(nextReward(1)?.level).toBe(3);
    expect(rewardsBetween(2, 3).map((r) => r.kind).sort()).toEqual(['cloth', 'pack']);
    expect(nextReward(25)).toBeNull();
    expect(CLOTHS[0]!.level).toBe(1);
    expect(TITLES[0]!.level).toBe(1);
  });
});

describe('rewards after a high first rating', () => {
  it('skips drill packs the rank already opened', () => {
    expect(bestTierOf(['silver', 'platinum', 'gold'])).toBe('platinum');
    expect(nextReward(2, 'platinum')).toMatchObject({ kind: 'cloth', level: 3 });
    expect(rewardsBetween(2, 3, 'platinum').map((r) => r.kind)).toEqual(['cloth']);
    expect(rewardsBetween(2, 3, null).map((r) => r.kind).sort()).toEqual(['cloth', 'pack']);
    expect(nextReward(14, 'diamond')).toMatchObject({ kind: 'cloth', level: 15 });
  });
});
