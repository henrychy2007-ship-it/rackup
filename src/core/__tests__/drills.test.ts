import raw from '../../content/drills.v1.json';
import { drillScore, validateLibrary } from '../drills';

describe('drill library', () => {
  const lib = validateLibrary(raw);

  it('ships exactly the 8 approved drills in order', () => {
    expect(lib.drills.map((d) => [d.name, d.tag, d.testLayout, d.rated])).toEqual([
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
