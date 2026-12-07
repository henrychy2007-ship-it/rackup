import { buildBackup, parseBackup, summarize, validateBackup, type BackupData } from '../backup';

const data = (): BackupData => ({
  sessions: [
    {
      id: 's1',
      kind: 'rating_test',
      game: '8ball',
      playerId: 'local',
      startedAt: 1000,
      endedAt: 2000,
      localDay: '2026-12-07',
      isoWeek: '2026-W50',
      contentVersion: 1,
      scoringVersion: 1,
    },
    {
      id: 's2',
      kind: 'rating_test',
      game: '8ball',
      playerId: 'local',
      startedAt: 3000,
      endedAt: null,
      localDay: '2026-12-08',
      isoWeek: '2026-W50',
      contentVersion: 1,
      scoringVersion: 1,
    },
  ],
  attempts: [
    { sessionId: 's1', drillId: 'potting', shotIndex: 0, result: 'make', createdAt: 1100 },
    { sessionId: 's1', drillId: 'speed', shotIndex: 0, result: 'close', createdAt: 1200 },
    { sessionId: 's2', drillId: 'cueBall', shotIndex: 0, result: 'out', createdAt: 3100 },
  ],
  ratings: [
    { sessionId: 's1', potting: 80, speed: 55, cueBall: 40, overall: 58, tier: 'gold', scoringVersion: 1, createdAt: 2000 },
  ],
  tableDays: [{ playerId: 'local', localDay: '2026-12-07', isoWeek: '2026-W50', sessionCount: 1 }],
});

const file = (mut?: (o: Record<string, any>) => void) => {
  const o = JSON.parse(JSON.stringify(buildBackup(data(), 5000, '1.0.0')));
  mut?.(o);
  return o;
};

const error = (o: unknown) => {
  const r = validateBackup(o);
  if (r.ok) throw new Error('expected rejection');
  return r.error;
};

describe('backup', () => {
  it('round-trips through JSON text', () => {
    const r = parseBackup(JSON.stringify(buildBackup(data(), 5000, '1.0.0')));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.sessions).toEqual(data().sessions);
    expect(r.data.attempts).toEqual(data().attempts); // order preserved
    expect(r.data.ratings).toEqual(data().ratings);
    expect(r.data.exportedAt).toBe(5000);
  });

  it('summarizes for the confirmation dialog', () => {
    expect(summarize(data())).toEqual({ ratings: 1, sessions: 2, attempts: 3, latestRatingAt: 2000 });
  });

  it('rejects non-JSON, foreign JSON and newer schema versions with readable errors', () => {
    expect(parseBackup('{oops')).toEqual({ ok: false, error: 'This file is not valid JSON.' });
    expect(error({ hello: 'world' })).toMatch(/not a RackUp practice file/);
    expect(error(file((o) => (o.schemaVersion = 2)))).toMatch(/newer version/);
    expect(error(file((o) => delete o.schemaVersion))).toMatch(/schemaVersion/);
  });

  it('rejects broken rows and dangling references', () => {
    expect(error(file((o) => (o.ratings[0].overall = 101)))).toMatch(/ratings\[0\].*overall/);
    expect(error(file((o) => (o.ratings[0].tier = 'legend')))).toMatch(/tier/);
    expect(error(file((o) => (o.attempts[0].sessionId = 'nope')))).toMatch(/not in the file/);
    expect(error(file((o) => (o.ratings[0].sessionId = 'nope')))).toMatch(/not a rating test/);
    expect(error(file((o) => (o.sessions[0].localDay = '7/12/2026')))).toMatch(/localDay/);
    expect(error(file((o) => o.sessions.push({ ...o.sessions[0] })))).toMatch(/Duplicate session/);
    expect(error(file((o) => (o.sessions = 'x')))).toMatch(/sessions/);
  });

  it('keeps skill vocab rules: a potting "make" is not a valid speed result', () => {
    expect(error(file((o) => (o.attempts[1].result = 'make')))).toMatch(/not a valid speed result/);
    expect(error(file((o) => (o.attempts[0].drillId = 'banks')))).toMatch(/unknown rating-test skill/);
  });

  it('rejects oversized files before parsing', () => {
    expect(parseBackup(' '.repeat(10 * 1024 * 1024 + 1)).ok).toBe(false);
  });
});
