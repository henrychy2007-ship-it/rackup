import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';

import { backupFileName, buildBackup, parseBackup, type ValidationResult } from '@/core/backup';
import { localDay } from '@/core/time';
import { readSnapshot } from '@/db/backup';

const appVersion = () => Constants.expoConfig?.version ?? 'unknown';

/** Writes the snapshot to the cache dir and opens the native share/Files sheet. Nothing is uploaded. */
export async function exportPracticeFile(db: SQLiteDatabase, now = Date.now()): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  const backup = buildBackup(await readSnapshot(db), now, appVersion());
  const file = new File(Paths.cache, backupFileName(localDay(now, -new Date(now).getTimezoneOffset())));
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(backup, null, 2));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Save your RackUp practice file',
  });
}

/** Lets the player pick a file and validates it. Returns null if they cancel. Does not touch the DB. */
export async function pickPracticeFile(): Promise<ValidationResult | null> {
  const res = await DocumentPicker.getDocumentAsync({
    // Some Files providers don't tag .json correctly, so accept anything and let the validator decide.
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled) return null;
  const asset = res.assets[0];
  if (!asset) return null;
  const file = new File(asset.uri);
  try {
    return parseBackup(await file.text());
  } finally {
    if (file.exists) file.delete();
  }
}
