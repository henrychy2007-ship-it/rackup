import { rateTest } from '@/core/scoring';
import { TIERS } from '@/core/tiers';

import { attemptsFor, TIER_FIXTURES } from '../devActions';

it.each(TIERS.map((t) => t.id))('dev fixture for %s rates exactly that tier', (tier) => {
  const r = rateTest(attemptsFor(TIER_FIXTURES[tier]));
  expect(r?.tier).toBe(tier);
  expect(r?.skills).toEqual(TIER_FIXTURES[tier]);
});
