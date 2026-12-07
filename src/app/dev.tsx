import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

// `__DEV__` is a build-time constant: in release bundles this folds to `null` and Metro never
// includes the dev module or its state-injection code.
const DevMenu: ComponentType | null = __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/features/dev/DevMenu').DevMenu
  : null;

export default function DevRoute() {
  if (!DevMenu) return <Redirect href="/" />;
  return <DevMenu />;
}
