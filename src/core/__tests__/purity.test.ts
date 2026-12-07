import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

// Guard rails: core stays framework-free, and user-facing copy never makes claims we can't back.

function files(dir: string, ext = /\.tsx?$/): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === '__tests__' ? [] : files(p, ext);
    return ext.test(name) ? [p] : [];
  });
}

const SRC = join(__dirname, '..', '..');

it('src/core imports nothing from react, react-native or expo', () => {
  const offenders = files(join(SRC, 'core')).filter((f) =>
    /from\s+['"](react|react-native|expo[^'"]*)['"/]/.test(readFileSync(f, 'utf8')),
  );
  expect(offenders).toEqual([]);
});

it('no banned marketing claims in app source', () => {
  const banned = /\b(official|certified|real skill|100% offline|zero network|10 minutes)\b/i;
  const offenders = files(SRC).filter((f) => banned.test(readFileSync(f, 'utf8')));
  expect(offenders).toEqual([]);
});
