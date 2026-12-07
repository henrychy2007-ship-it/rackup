import { addFriend, challengeQuery, isPlayerCode, makePlayerCode, outcome, parseChallenge, recordResult } from '../challenge';

const exists = (id: string) => id === 'D18';

describe('challenges', () => {
  it('makes readable player codes', () => {
    const code = makePlayerCode(() => 0.5);
    expect(isPlayerCode(code)).toBe(true);
    expect(isPlayerCode('RK-OOOOOO')).toBe(false);
  });

  it('round-trips a challenge through a link', () => {
    const c = { drillId: 'D18', score: 80, from: 'Henry', code: 'RK-ABCDEF', at: 1700000000000 };
    const q = Object.fromEntries(new URLSearchParams(challengeQuery(c)));
    expect(parseChallenge(q, exists)).toEqual(c);
    const reply = { ...c, vs: 75 };
    expect(parseChallenge(Object.fromEntries(new URLSearchParams(challengeQuery(reply))), exists)).toEqual(reply);
  });

  it('rejects junk from a link', () => {
    const ok = { d: 'D18', s: '80', n: 'Henry', c: 'RK-ABCDEF', t: '1' };
    expect(parseChallenge({ ...ok, d: 'D99' }, exists)).toBeNull();
    expect(parseChallenge({ ...ok, s: '101' }, exists)).toBeNull();
    expect(parseChallenge({ ...ok, c: 'nope' }, exists)).toBeNull();
    expect(parseChallenge({ ...ok, n: '<script>' }, exists)?.from).toBe('script');
  });

  it('keeps a head-to-head record per friend', () => {
    let f = addFriend([], 'rk-abcdef', 'Sam', 1);
    expect(f).toHaveLength(1);
    f = recordResult(f, 'RK-ABCDEF', 'Sam', 80, 70, 2);
    f = recordResult(f, 'RK-ABCDEF', 'Sam', 60, 70, 3);
    f = recordResult(f, 'RK-ZZZZZZ', 'Ana', 50, 50, 4);
    expect(f.find((x) => x.name === 'Sam')).toMatchObject({ wins: 1, losses: 1, draws: 0 });
    expect(f.find((x) => x.name === 'Ana')).toMatchObject({ draws: 1 });
    expect(outcome(1, 2)).toBe('loss');
  });
});
