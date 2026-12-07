import type { SQLiteDatabase } from 'expo-sqlite';
import { Share } from 'react-native';

import { challengeQuery, makePlayerCode, type Challenge, type Friend } from '@/core/challenge';
import { getMeta, setMeta } from '@/db/meta';

export interface Player {
  code: string;
  name: string;
}

export interface Incoming extends Challenge {
  /** Set once you've played it. */
  myScore?: number;
  /** A friend's answer to one of your challenges (already counted). */
  reply?: boolean;
}

async function readJson<T>(db: SQLiteDatabase, key: 'player' | 'friends' | 'challenges', fallback: T): Promise<T> {
  const v = await getMeta(db, key);
  if (!v) return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}

/** Your code is made once, on first use, and never changes. */
export async function getPlayer(db: SQLiteDatabase): Promise<Player> {
  const p = await readJson<Player | null>(db, 'player', null);
  if (p) return p;
  const fresh = { code: makePlayerCode(), name: '' };
  await setMeta(db, 'player', JSON.stringify(fresh));
  return fresh;
}

export const setPlayerName = async (db: SQLiteDatabase, name: string) =>
  setMeta(db, 'player', JSON.stringify({ ...(await getPlayer(db)), name: name.trim().slice(0, 24) }));

export const getFriends = (db: SQLiteDatabase) => readJson<Friend[]>(db, 'friends', []);
export const saveFriends = (db: SQLiteDatabase, f: Friend[]) => setMeta(db, 'friends', JSON.stringify(f));

export const getIncoming = (db: SQLiteDatabase) => readJson<Incoming[]>(db, 'challenges', []);
export const saveIncoming = (db: SQLiteDatabase, c: Incoming[]) => setMeta(db, 'challenges', JSON.stringify(c.slice(-30)));

export const challengeKey = (c: Pick<Challenge, 'code' | 'at'>) => `${c.code}-${c.at}`;

/** Links open the app through its URL scheme; the web preview uses its own origin. */
function linkFor(c: Challenge): string {
  const base = typeof window !== 'undefined' && window.location?.origin?.startsWith('http') ? `${window.location.origin}/challenge` : 'rackup://challenge';
  return `${base}?${challengeQuery(c)}`;
}

export async function shareChallenge(c: Challenge, drillName: string) {
  const reply = c.vs !== undefined;
  const msg = reply
    ? `${c.from} answered your RackUp challenge on ${drillName}: ${c.score} vs your ${c.vs}. Open to record it: ${linkFor(c)}`
    : `${c.from} scored ${c.score}/100 on ${drillName} in RackUp. Beat it: ${linkFor(c)}`;
  await Share.share({ message: msg });
}
