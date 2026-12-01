import { describe, expect, it, spyOn } from 'bun:test';
import { Content } from '../src/content';
import { CountryCache } from '../src/campaign/country-cache';
import { ModuleBundle } from '../src/campaign/module-bundle';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Digest } from '../src/session/digest';
import { Composition } from '../src/world/compose/composition';
import { WorldAssembler } from '../src/world/world-assembler';

// A country made once and kept for the lives after it (CountryCache, OR-4544) is kept by one player's starts, never by
// the process (seam-1130's CI: a country kept by one spec had been taken up by the next, its scrivener painted by the
// order the specs ran in). Two countries begun one after another under one keeping, then a third life in the first:
// that life takes its country up (only who comes installed), and is the very life begun whole with nothing kept, its
// files, its game and its checkpoint; and a start given no keeping takes up nothing another kept. (Wren's scrivener is
// of the company's part, painted after the country's people: the country's lines taken up hang their paintings too.)
const source = NodeBundleSource.shared;
async function life(seed: string, name: string, countries?: CountryCache) {
  const party = [{ name, raceId: 'human', classId: 'warrior' }];
  const w = await WorldAssembler.assemble(seed, source, { origin: 'wanderer', party,
    ...countries ? { countries } : {} });
  const s = await PlaySession.start(w.path, seed, w.source, { lazy: true, ...countries ? { countries } : {} });
  const files = Object.fromEntries([...(w.source as unknown as { files: Map<string, string> }).files]
    .sort(([a], [b]) => a.localeCompare(b)));
  return { files, digest: Digest.of(s.campaign), checkpoint: JSON.stringify(s.checkpoint()), path: w.path,
    source: w.source };
}
describe('a country kept for the lives after it', () => {
  it('is taken up only by the starts that kept it, and the life it begins is the one begun whole', async () => {
    const countries = new CountryCache();
    await life('wren', 'Wenna', countries);
    await life('kite', 'Wenna', countries);
    expect(countries.size).toBe(2);
    const installs = spyOn(ModuleBundle, 'load'), placed = spyOn(Composition, 'expand');
    try {
      const ids = () => installs.mock.calls.map(c => (c[0] as { id: string }).id);
      const kept = await life('wren', 'Mira', countries), taken = ids(), placings = placed.mock.calls.length;
      installs.mockClear(); placed.mockClear();
      const whole = await life('wren', 'Mira'), made = ids();
      // Only who comes installed into the country kept (its company's part first); the country too, begun whole. The
      // kits, which name nothing of the company's part, are the country's: none installed again (start2-1201).
      expect([taken.includes('region'), taken[0]]).toEqual([false, 'region-company']);
      const kits = (await ModuleBundle.campaign(whole.path, whole.source, Content.vocabulary(), 'wren')).composition!
        .placements.flatMap(p => p.modules.map(m => m.id));
      expect([kits.length > 0, taken.filter(id => kits.includes(id))]).toEqual([true, []]);
      expect(kits.every(id => made.includes(id))).toBe(true);
      expect(made.includes('region')).toBe(true);
      // Its files, and the kits placed against them, taken up as they were kept for Wenna, whose company was the same
      // (RegionWriter.written, RegionHeld): placed again only for the life begun whole.
      expect([placings, placed.mock.calls.length > 0]).toEqual([0, true]);
      expect(kept.files).toEqual(whole.files);
      expect(kept.digest).toBe(whole.digest);
      expect(kept.checkpoint === whole.checkpoint).toBe(true);
    } finally { installs.mockRestore(); placed.mockRestore(); }
  }, 240000);
});
