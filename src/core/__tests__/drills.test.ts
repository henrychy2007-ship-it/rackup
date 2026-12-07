import raw from '../../content/drills.v1.json';
import { drillScore, shotSteps, validateLibrary } from '../drills';
import { TIERS } from '../tiers';

describe('drill library', () => {
  const lib = validateLibrary(raw);

  it('keeps the 8 original drills first, in order', () => {
    expect(lib.drills.slice(0, 8).map((d) => [d.name, d.tag, d.testLayout, d.rated])).toEqual([
      ['Short straight pot', 'potting', false, true],
      ['Medium cut', 'potting', true, true],
      ['Long pot', 'potting', false, true],
      ['Stop-shot zone', 'speed', true, true],
      ['Draw to a distance zone', 'speed', false, true],
      ['Follow to a zone', 'cueBall', true, true],
      ['Stun on a small angle', 'cueBall', false, true],
      ['One-rail bank', 'bank', false, false],
    ]);
  });

  it('has 6 drills per tier, with run-outs from Bronze up', () => {
    expect(lib.drills).toHaveLength(36);
    for (const t of TIERS) expect(lib.drills.filter((d) => d.tier === t.id)).toHaveLength(6);
    const runs = lib.drills.filter((d) => d.scoring === 'run');
    expect(runs.length).toBeGreaterThanOrEqual(8);
    expect(runs.some((d) => d.diagram.rack!.balls.length === 10)).toBe(true);
  });

  it('turns every drill into animatable shots', () => {
    for (const d of lib.drills) {
      const steps = shotSteps(d.diagram);
      expect(steps.length).toBe(d.diagram.rack ? d.diagram.rack.balls.length : 1);
      for (const s of steps) {
        expect(s.cue.length).toBeGreaterThanOrEqual(2);
        expect(s.object.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('rejects a run-out that skips a ball', () => {
    const bad = JSON.parse(JSON.stringify(raw));
    const run = bad.drills.find((d: { scoring: string }) => d.scoring === 'run');
    run.diagram.rack.steps.pop();
    expect(() => validateLibrary(bad)).toThrow(/one step per ball/);
  });

  it('rejects a broken library', () => {
    const bad = JSON.parse(JSON.stringify(raw));
    bad.drills[7].rated = true;
    expect(() => validateLibrary(bad)).toThrow(/only Bank is unrated/);
    const off = JSON.parse(JSON.stringify(raw));
    off.drills[0].diagram.cueBall = [5, 1];
    expect(() => validateLibrary(off)).toThrow(/on the table/);
  });

  it('scores drills on the same 0-100 scale as the test', () => {
    expect(drillScore(Array(10).fill('make'), 'pot')).toBe(100);
    expect(drillScore([...Array(5).fill('in'), ...Array(5).fill('close')], 'zone')).toBe(75);
    expect(drillScore(Array(9).fill('in'), 'zone')).toBeNull();
    expect(() => drillScore(Array(10).fill('make'), 'zone')).toThrow();
  });
});
