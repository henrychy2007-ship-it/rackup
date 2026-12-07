import { RESULT_OPTIONS } from './scoring';
import { TIERS } from './tiers';
import { SKILLS, type Game, type Skill, type TierId } from './types';

// Versioned practice-file format. Pure: serialisation and validation only, no I/O.

export const BACKUP_FORMAT = 'rackup-backup';
export const BACKUP_SCHEMA_VERSION = 1;
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export type SessionKind = 'rating_test' | 'practice';

export interface BackupSession {
  id: string;
  kind: SessionKind;
  game: Game;
  playerId: string;
  startedAt: number;
  endedAt: number | null;
  localDay: string;
  isoWeek: string;
  contentVersion: number;
  scoringVersion: number;
}

export interface BackupAttempt {
  sessionId: string;
  drillId: string;
  shotIndex: number;
  result: string;
  createdAt: number;
}

export interface BackupRating {
  sessionId: string;
  potting: number;
  speed: number;
  cueBall: number;
  overall: number;
  tier: TierId;
  scoringVersion: number;
  createdAt: number;
}

/** Derived from sessions. Exported for readability; ignored on restore and recomputed by the DB view. */
export interface BackupTableDay {
  playerId: string;
  localDay: string;
  isoWeek: string;
  sessionCount: number;
}

export interface BackupV1 {
  format: typeof BACKUP_FORMAT;
  schemaVersion: 1;
  exportedAt: number;
  appVersion: string;
  sessions: BackupSession[];
  /** In original tap order. Restore preserves this order (undo/resume depend on it). */
  attempts: BackupAttempt[];
  ratings: BackupRating[];
  tableDays: BackupTableDay[];
}

export type BackupData = Omit<BackupV1, 'format' | 'schemaVersion' | 'exportedAt' | 'appVersion'>;

export function buildBackup(data: BackupData, exportedAt: number, appVersion: string): BackupV1 {
  return { format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt, appVersion, ...data };
}

export function backupFileName(localDay: string): string {
  return `rackup-backup-${localDay}.json`;
}

export interface BackupSummary {
  ratings: number;
  sessions: number;
  attempts: number;
  latestRatingAt: number | null;
}

export function summarize(b: Pick<BackupV1, 'ratings' | 'sessions' | 'attempts'>): BackupSummary {
  return {
    ratings: b.ratings.length,
    sessions: b.sessions.length,
    attempts: b.attempts.length,
    latestRatingAt: b.ratings.reduce<number | null>((m, r) => (m === null || r.createdAt > m ? r.createdAt : m), null),
  };
}

// ---------- validation ----------

export type ValidationResult = { ok: true; data: BackupV1 } | { ok: false; error: string };

class Invalid extends Error {}

const fail = (msg: string): never => {
  throw new Invalid(msg);
};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function str(o: Record<string, unknown>, k: string, where: string): string {
  const v = o[k];
  return typeof v === 'string' && v.length > 0 && v.length <= 200 ? v : fail(`${where}: "${k}" must be a non-empty string`);
}

function int(o: Record<string, unknown>, k: string, where: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const v = o[k];
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
    ? v
    : fail(`${where}: "${k}" must be a whole number between ${min} and ${max}`);
}

function oneOf<T extends string>(o: Record<string, unknown>, k: string, where: string, allowed: readonly T[]): T {
  const v = o[k];
  return allowed.includes(v as T) ? (v as T) : fail(`${where}: "${k}" must be one of ${allowed.join(', ')}`);
}

function arr(o: Record<string, unknown>, k: string): unknown[] {
  const v = o[k];
  return Array.isArray(v) ? v : fail(`"${k}" must be a list`);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const WEEK = /^\d{4}-W\d{2}$/;
const GAMES: readonly Game[] = ['8ball', '9ball', 'chinese8'];
const KINDS: readonly SessionKind[] = ['rating_test', 'practice'];
const TIER_IDS = TIERS.map((t) => t.id);

function session(v: unknown, i: number): BackupSession {
  const w = `sessions[${i}]`;
  if (!isObj(v)) return fail(`${w} must be an object`);
  const localDay = str(v, 'localDay', w);
  const isoWeek = str(v, 'isoWeek', w);
  if (!DAY.test(localDay)) fail(`${w}: "localDay" must look like 2026-12-07`);
  if (!WEEK.test(isoWeek)) fail(`${w}: "isoWeek" must look like 2026-W50`);
  const endedAt = v.endedAt === null ? null : int(v, 'endedAt', w);
  return {
    id: str(v, 'id', w),
    kind: oneOf(v, 'kind', w, KINDS),
    game: oneOf(v, 'game', w, GAMES),
    playerId: str(v, 'playerId', w),
    startedAt: int(v, 'startedAt', w),
    endedAt,
    localDay,
    isoWeek,
    contentVersion: int(v, 'contentVersion', w, 1),
    scoringVersion: int(v, 'scoringVersion', w, 1),
  };
}

function attempt(v: unknown, i: number, kinds: Map<string, SessionKind>): BackupAttempt {
  const w = `attempts[${i}]`;
  if (!isObj(v)) return fail(`${w} must be an object`);
  const sessionId = str(v, 'sessionId', w);
  const kind = kinds.get(sessionId) ?? fail(`${w}: session "${sessionId}" is not in the file`);
  const drillId = str(v, 'drillId', w);
  const result = str(v, 'result', w);
  if (kind === 'rating_test') {
    if (!SKILLS.includes(drillId as Skill)) fail(`${w}: unknown rating-test skill "${drillId}"`);
    if (!(RESULT_OPTIONS[drillId as Skill] as readonly string[]).includes(result)) {
      fail(`${w}: "${result}" is not a valid ${drillId} result`);
    }
  }
  return { sessionId, drillId, shotIndex: int(v, 'shotIndex', w, 0, 999), result, createdAt: int(v, 'createdAt', w) };
}

function rating(v: unknown, i: number, kinds: Map<string, SessionKind>): BackupRating {
  const w = `ratings[${i}]`;
  if (!isObj(v)) return fail(`${w} must be an object`);
  const sessionId = str(v, 'sessionId', w);
  if (kinds.get(sessionId) !== 'rating_test') fail(`${w}: session "${sessionId}" is not a rating test in the file`);
  return {
    sessionId,
    potting: int(v, 'potting', w, 0, 100),
    speed: int(v, 'speed', w, 0, 100),
    cueBall: int(v, 'cueBall', w, 0, 100),
    overall: int(v, 'overall', w, 0, 100),
    tier: oneOf(v, 'tier', w, TIER_IDS),
    scoringVersion: int(v, 'scoringVersion', w, 1),
    createdAt: int(v, 'createdAt', w),
  };
}

function unique<T>(items: T[], key: (t: T) => string, what: string) {
  const seen = new Set<string>();
  for (const it of items) {
    const k = key(it);
    if (seen.has(k)) fail(`Duplicate ${what}: ${k}`);
    seen.add(k);
  }
}

/** Accepts parsed JSON. Returns a fully typed snapshot or a message a player can read. */
export function validateBackup(json: unknown): ValidationResult {
  try {
    if (!isObj(json) || json.format !== BACKUP_FORMAT) fail('This is not a RackUp practice file.');
    const root = json as Record<string, unknown>;
    const version = root.schemaVersion;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) fail('The file has no valid schemaVersion.');
    if ((version as number) > BACKUP_SCHEMA_VERSION) {
      fail('This file was made by a newer version of RackUp. Update the app, then try again.');
    }
    const exportedAt = int(root, 'exportedAt', 'file');
    const appVersion = typeof root.appVersion === 'string' ? root.appVersion : 'unknown';

    const sessions = arr(root, 'sessions').map(session);
    unique(sessions, (s) => s.id, 'session id');
    const kinds = new Map(sessions.map((s) => [s.id, s.kind]));

    const attempts = arr(root, 'attempts').map((a, i) => attempt(a, i, kinds));
    unique(attempts, (a) => `${a.sessionId}/${a.drillId}/${a.shotIndex}`, 'attempt');

    const ratings = arr(root, 'ratings').map((r, i) => rating(r, i, kinds));
    unique(ratings, (r) => r.sessionId, 'rating for session');

    // Ignored on restore, but must at least be a list if present.
    if (root.tableDays !== undefined) arr(root, 'tableDays');

    return {
      ok: true,
      data: {
        format: BACKUP_FORMAT,
        schemaVersion: 1,
        exportedAt,
        appVersion,
        sessions,
        attempts,
        ratings,
        tableDays: [],
      },
    };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}

/** Parse + validate raw file text, including size and JSON syntax errors. */
export function parseBackup(text: string): ValidationResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'This file is too large to be a RackUp practice file.' };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  return validateBackup(json);
}
