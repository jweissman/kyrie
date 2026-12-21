import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Where the country still depends on who comes (OR-4543, OR-4544;
// doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28)'s
// seven crossings), counted, with a ratchet that only falls: a country written from who comes cannot be made once a
// seed and kept for every life (CountryCache), only for lives alike in that crossing. Each crossing still open is held
// by the line that makes it, found in its file; moved, its line is gone and this fails until the crossing is closed
// here, with how, and the ratchet lowered by one. (perf7's seven, the family counted with the letter's origin apart:
// eight; the company's own lines and the campaign file closed by seam-1130's steps 2 and 4, the letter by step 3;
// five open.)
const open = 5;
const crossings: { name: string; at?: [string, RegExp]; closed?: string }[] = [
  { name: 'the company\'s own lines in the region module (company.kyr)',
    closed: 'step 2: a module of its own, installed under the country\'s namespace (company.json, ModuleExtension)' },
  { name: 'the letter from home, read at a market town\'s scrivener\'s in the country\'s lines',
    closed: 'step 3: read with the company\'s own lines (teachers.kyrt\'s scrivenerletter, RegionMarket.letters)' },
  { name: 'the origin, which chooses the undertown\'s sections',
    at: ['src/world/region-undertown.ts', /region\.origin \? \{ \[`from\$\{region\.origin\}`\]/] },
  { name: 'the family: a kin origin\'s household drawn of the protagonist\'s people by the placements',
    at: ['src/world/story-people.ts', /kin\?\.folk \? \{ folk: kin\.folk/] },
  { name: 'contacts, a company with no origin, read by each placement\'s word',
    at: ['src/world/scenario-word.ts', /at: \{ region: Region; contacts: Contact\[\] \}/] },
  { name: 'the inn\'s count, which reads the start\'s modules and writes the country again',
    at: ['src/world/world-assembler.ts', /RegionHeld\.of\(region, listed,/] },
  { name: 'a kin origin\'s name, the drover\'s household\'s',
    at: ['src/world/origins.ts', /FamilyNames\.household\(\{ key: `\$\{town\.name\}:drover`/] },
  { name: 'the campaign file, the country\'s modules and the start\'s listed as one',
    closed: 'step 4: the manifest names its country apart (CampaignManifest.country), who comes after its boundary' },
];
describe('where the country depends on who comes', () => {
  it('is each crossing still open, found where it is made, and no more than the ratchet', () => {
    const root = resolve(import.meta.dir, '../..');
    const gone = crossings.filter(c => c.at && !c.at[1].test(readFileSync(resolve(root, c.at[0]), 'utf8')))
      .map(c => c.name);
    expect(gone).toEqual([]);
    expect(crossings.filter(c => !c.at === !c.closed)).toEqual([]);
    expect(crossings.filter(c => c.at).length).toBe(open);
  });
});
