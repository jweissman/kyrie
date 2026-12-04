import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PerkMap } from '../../scripts/perk-map';
import { PerkForms } from '../../src/canon/perk-forms';
import { PerkReading } from '../../scripts/perk-reading';
import { AtomicFile } from '../../src/cli/atomic-file';

// The perk map (OR-6091): its coverage only rises, and its page is what the census says now.
describe('the perk map', () => {
  beforeAll(async () => {
    await PerkReading.write(process.cwd());
    PerkForms.reread();
    await AtomicFile.write(PerkMap.out, `${PerkMap.markdown()}\n`);
  });
  it('holds its coverage: elements with a boost and elements with a trade-off never fall', () => {
    const now = PerkMap.coverage(), held = PerkMap.held();
    expect(now.boosted).toBeGreaterThanOrEqual(held.boosted);
    expect(now.tradedOff).toBeGreaterThanOrEqual(held.tradedOff);
  });
  it('keeps Mercy\'s reading of the perks as the text reads now (bun scripts/perk-map.ts --write)', () => {
    expect(JSON.parse(readFileSync(PerkMap.reading, 'utf8'))).toEqual(PerkForms.read());
  });
  it('is written as the census reads it (bun scripts/perk-map.ts --write)', () => {
    expect(readFileSync(PerkMap.out, 'utf8')).toBe(`${PerkMap.markdown()}\n`);
  });
  it('touches an element only by what a perk\'s Kyr reads or writes: the sheriff by the desert and the law', () => {
    const touched = new Set(PerkMap.census().filter(r => r.touches.some(t => t.perk === 'howdy_sheriff'))
      .map(r => r.element));
    for (const e of ['desert', 'reeve', 'lawyer', 'game_warden', 'lore', 'search', 'intimidation', 'blue']) {
      expect(touched.has(e)).toBe(true);
    }
    expect(['marsh', 'insight', 'red', 'farmer'].filter(e => touched.has(e))).toEqual([]);
  });
});
