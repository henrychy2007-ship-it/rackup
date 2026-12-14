import React from 'react';
import { Composition } from 'remotion';

import { FPS, H, W } from './theme';
import { tipFrames, TipVideo } from './TipVideo';
import { tips } from './tips';

export const Root: React.FC = () => (
  <>
    {tips.map((tip) => (
      <Composition
        key={tip.id}
        id={tip.id}
        component={TipVideo}
        durationInFrames={tipFrames(tip, FPS)}
        fps={FPS}
        width={W}
        height={H}
        defaultProps={{ tip }}
      />
    ))}
  </>
);
