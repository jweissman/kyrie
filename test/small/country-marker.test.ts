import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CountryMarker } from '../../src/cli/country-marker';

// The frontier knows a country already in the world by one entity only it declares; Fendley's marker was Mabyn, whom
// the Lull has too (26 December).
describe('a country\'s marker', () => {
  let root = '';
  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'kyrie-marker-'));
    const write = async (path: string, text: string) => {
      await mkdir(join(root, 'data/adventures', path, '..'), { recursive: true });
      await writeFile(join(root, 'data/adventures', path), text);
    };
    await write('countries.json', JSON.stringify({ countries: [{ id: 'fen', bundle: 'fen/placed.json', marker: 'mabyn' },
      { id: 'lull', bundle: 'lull/placed.json', marker: 'gale' }] }));
    await write('fen/folk.kyr', 'Module fen "Fen" {\n  Person mabyn "Mabyn Undler" at green { }\n}');
    await write('lull/folk.kyr', 'Module lull "Lull" {\n  Person mabyn "Mabyn Gale" at quay { }\n  Person gale "Gale" at quay { }\n}');
    await write('other/folk.kyr', 'Module other "Other" {\n  // Nothing to do with mabyn.\n}');
  });
  afterAll(async () => { await rm(root, { recursive: true, force: true }); });
  it('is said to its author where another adventure declares it, and to nobody else', () => {
    expect(CountryMarker.shared(root, 'fen')).toEqual([expect.stringMatching(/known by mabyn .* whom lull has too/)]);
    expect([CountryMarker.shared(root, 'lull'), CountryMarker.shared(root, 'other')]).toEqual([[], []]);
    expect(CountryMarker.shared(join(root, 'nowhere'), 'fen')).toEqual([]);
  });
});
