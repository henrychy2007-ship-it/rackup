export const RETEST_SESSIONS = 2;

export interface RetestInput {
  hasRating: boolean;
  /** Finished hall sessions after the latest completed rating test. */
  hallSessionsSinceTest: number;
  /** An unfinished rating test exists (it was unlocked when started, so it may always be resumed). */
  testInProgress: boolean;
}

export type RetestStatus =
  | { state: 'first' | 'resume' | 'unlocked' }
  | { state: 'locked'; completed: number; required: number };

export function retestStatus({ hasRating, hallSessionsSinceTest, testInProgress }: RetestInput): RetestStatus {
  if (testInProgress) return { state: 'resume' };
  if (!hasRating) return { state: 'first' };
  if (hallSessionsSinceTest >= RETEST_SESSIONS) return { state: 'unlocked' };
  return { state: 'locked', completed: hallSessionsSinceTest, required: RETEST_SESSIONS };
}
