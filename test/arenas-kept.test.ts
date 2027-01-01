import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ArenasKept } from '../scripts/arenas/kept';
import { ArenaBook } from '../scripts/arenas/arena-book';

// The arenas the title's sword opens are drawn as the site is built (OR-14119), and drawn again only when what they are
// drawn from changes.
describe('the arenas kept for the site', () => {
  let root = '';
  const put = (file: string, text: string) => Bun.write(join(root, file), text);
  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'kyrie-kept-'));
    await put('packages/kyr-cartographer/src/relief/walls.ts', 'one');
    await put('src/topology/arenas/great-hall.ts', 'two');
    await put('scripts/arenas/arena-tiles.ts', 'three');
  });
  afterAll(() => rm(root, { recursive: true, force: true }));
  test('are known by all the code that draws them, and by nothing else', async () => {
    const first = await ArenasKept.digest(root);
    await put('src/topology/arenas/notes.txt', 'nothing that draws');
    expect(await ArenasKept.digest(root)).toBe(first);
    await put('packages/kyr-cartographer/src/relief/walls.ts', 'one, thicker');
    expect(await ArenasKept.digest(root)).not.toBe(first);
  });
  test('are arenas that there are', () => {
    const { shown } = ArenasKept;
    expect(shown.map(({ kind, key }) => ArenaBook.all.of(kind, key).kind)).toEqual(shown.map(s => s.kind));
  });
});
