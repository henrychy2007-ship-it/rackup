import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { captureRef } from 'react-native-view-shot';

import type { CardHandle } from './RatingCard';

/** Renders the card view to a PNG in the cache dir and opens the native share sheet. No upload. */
export async function shareRatingCard(view: RefObject<CardHandle | null>): Promise<void> {
  if (!view.current) throw new Error('Card is not ready yet.');
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  const uri = await captureRef(view, { format: 'png', quality: 1, result: 'tmpfile', fileName: 'rackup-rating' });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your RackUp rating' });
}
