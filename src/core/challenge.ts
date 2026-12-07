// Friend challenges without a server: a challenge is a link carried by any chat app.
// Player A shares "beat my 80 on Gold Pattern"; B opens it, plays the drill, and shares the result back.

export interface Challenge {
  drillId: string;
  /** Challenger's score, 0-100. */
  score: number;
  /** Challenger's display name and player code. */
  from: string;
  code: string;
  at: number;
  /** Present on a reply: the score the replier was answering. */
  vs?: number;
}

export interface Friend {
  code: string;
  name: string;
  wins: number;
  losses: number;
  draws: number;
  lastAt: number;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

export function makePlayerCode(rand: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return `RK-${s}`;
}

export const isPlayerCode = (s: string) => /^RK-[A-HJ-NP-Z2-9]{6}$/.test(s.trim().toUpperCase());

const cleanName = (s: string) => s.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 24);

export function challengeQuery(c: Challenge): string {
  const q: Record<string, string> = { d: c.drillId, s: String(c.score), n: cleanName(c.from), c: c.code, t: String(c.at) };
  if (c.vs !== undefined) q.vs = String(c.vs);
  return Object.entries(q)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
}

/** Validates everything that arrives from a link; returns null for anything malformed. */
export function parseChallenge(p: Record<string, string | string[] | undefined>, drillExists: (id: string) => boolean): Challenge | null {
  const one = (k: string) => (Array.isArray(p[k]) ? p[k][0] : p[k]);
  const drillId = one('d');
  const score = Number(one('s'));
  const from = cleanName(one('n') ?? '');
  const code = (one('c') ?? '').toUpperCase();
  const at = Number(one('t'));
  const vsRaw = one('vs');
  const vs = vsRaw === undefined ? undefined : Number(vsRaw);
  if (!drillId || !drillExists(drillId)) return null;
  if (!Number.isInteger(score) || score < 0 || score > 100) return null;
  if (!from || !isPlayerCode(code) || !Number.isFinite(at)) return null;
  if (vs !== undefined && (!Number.isInteger(vs) || vs < 0 || vs > 100)) return null;
  return vs === undefined ? { drillId, score, from, code, at } : { drillId, score, from, code, at, vs };
}

export function addFriend(list: readonly Friend[], code: string, name: string, at: number): Friend[] {
  const c = code.trim().toUpperCase();
  const n = cleanName(name) || c;
  const i = list.findIndex((f) => f.code === c);
  if (i >= 0) return list.map((f, k) => (k === i ? { ...f, name: n, lastAt: at } : f));
  return [...list, { code: c, name: n, wins: 0, losses: 0, draws: 0, lastAt: at }];
}

/** Head-to-head from my side. */
export function recordResult(list: readonly Friend[], code: string, name: string, mine: number, theirs: number, at: number): Friend[] {
  const withFriend = addFriend(list, code, name, at);
  return withFriend.map((f) =>
    f.code !== code.toUpperCase()
      ? f
      : {
          ...f,
          wins: f.wins + (mine > theirs ? 1 : 0),
          losses: f.losses + (mine < theirs ? 1 : 0),
          draws: f.draws + (mine === theirs ? 1 : 0),
          lastAt: at,
        },
  );
}

export type Outcome = 'win' | 'loss' | 'draw';
export const outcome = (mine: number, theirs: number): Outcome => (mine > theirs ? 'win' : mine < theirs ? 'loss' : 'draw');
