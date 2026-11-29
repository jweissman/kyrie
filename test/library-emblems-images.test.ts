import { describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import library from '../data/paintings/library.json';

// The library's nine emblems (data/paintings/library.json), the encyclopedia's top groups, each the cut of its cell in
// the owner's sheet assets/emblems.png: cut afresh (python3 scripts/library-emblems.py --check), each copy that cut
// within what writing it lossily loses. It reads the sheet in assets/, so it is the images lane's (CI's images job).
describe.skipIf(!process.env.KYRIE_IMAGES)('the library\'s emblems, as cut', () => {
  it('has a copy of every emblem the manifest names', () => {
    expect(library.groups.map(g => g.file).filter(f => !existsSync(`web/reader/${f}`))).toEqual([]);
  });
  it('is each a fresh cut of its sheet', () => {
    const run = spawnSync('python3', ['scripts/library-emblems.py', '--check'], { encoding: 'utf8' });
    expect([run.status, `${run.stdout}${run.stderr}`.trim()]).toEqual([0, 'Every one of 9 emblems is its cut']);
  }, 60000);
});
