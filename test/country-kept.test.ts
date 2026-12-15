import { describe, expect, it, spyOn } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { StartSnapshotFiles } from '../src/cli/start-snapshot-files';
import type { CreatureGenerationContext } from '../src/content';
import { WorldDrawings } from '../src/world/world-drawings';
import { Content } from '../src/content';
import { CountryCache } from '../src/campaign/country-cache';
import { ModuleBundle } from '../src/campaign/module-bundle';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PendingPlacements } from '../src/campaign/pending-placements';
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
    source: w.source, held: PendingPlacements.held(s.campaign).flatMap(p => p.requests.map(r => r.id)) };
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
      const kits = Composition.of(await ModuleBundle.campaign(whole.path, whole.source, Content.vocabulary(), 'wren'))!
        .placements.flatMap(p => p.modules.map(m => m.id));
      expect([kits.length > 0, taken.filter(id => kits.includes(id))]).toEqual([true, []]);
      // Each installed, or held back until the company nears it (a kit that may wait: KitManifest.lazy, OR-7850).
      expect([kits.filter(id => !made.includes(id) && !whole.held.includes(id)), whole.held.length > 0])
        .toEqual([[], true]);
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
// The oracle of a country's writing taken up (OR-8388): a life set out into a country kept by another life's start
// writes the same files, byte for byte, as the same life into the country drawn and written afresh. The lives are
// those a keeping of the writing must tell apart, or may share: a company with an origin, by two names and two callings
// (only the manifest's party should differ between them), a company of three with no origin (its contacts are drawn
// from its members), the kin origin (the drover's family the protagonist's people), a commoner alone (its standing's
// modules), and the oubliette, which takes the company's gear. About a minute: CI's suite and the night's, beside the
// country kept above (test/small/world-starters: one spec file that starts whole worlds, not two).
type Life = { party: CreatureGenerationContext[]; origin?: string; opening?: string };
const one = (name: string, raceId: string, classId: string): CreatureGenerationContext => ({ name, raceId, classId });
const lives: Record<string, Life> = {
  'an origin, Aud the warrior': { party: [one('Aud', 'human', 'warrior')], origin: 'wanderer' },
  'an origin, Brann the cleric': { party: [one('Brann', 'dwarf', 'cleric')], origin: 'wanderer' },
  'a company of three, no origin': { party: [one('Elen', 'elf', 'ranger'), one('Bran', 'human', 'warrior'),
    one('Dori', 'dwarf', 'cleric')] },
  'the kin origin': { party: [one('Moll', 'halfling', 'thief')], origin: 'kin' },
  'a commoner alone': { party: [{ ...one('Tam', 'human', 'commoner'), standing: 'commoner' }], origin: 'wanderer' },
  'the oubliette, its gear taken': { party: [one('Wenna', 'human', 'warrior')], opening: 'oubliette' },
};
const writingSeed = 'iscoed';
// What a start's assembly writes, by path, the manifest apart.
const written = async (life: Life, countries?: CountryCache) => {
  const { source } = await WorldAssembler.assemble(writingSeed, NodeBundleSource.shared, {
    party: structuredClone(life.party),
    ...life.origin ? { origin: life.origin } : {}, ...life.opening ? { opening: life.opening } : {},
    ...countries ? { countries } : {} });
  return Object.fromEntries([...(source as OverlayBundleSource).written]);
};
describe('a country\'s writing taken up for a life', () => {
  it('writes every file of each life as the country drawn afresh writes it', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-writing-'));
    try {
      // The country kept by another life's start (an elf ranger with no origin), in a store of its own.
      const kept = new CountryCache(StartSnapshotFiles.open(process.cwd(), dir));
      await written({ party: [one('Bera', 'elf', 'ranger')] }, kept);
      await kept.written();
      for (const [name, life] of Object.entries(lives)) {
        WorldDrawings.forget(NodeBundleSource.shared);
        const fresh = await written(life), taken = await written(life, kept);
        expect([name, Object.keys(taken).sort()]).toEqual([name, Object.keys(fresh).sort()]);
        for (const path of Object.keys(fresh)) { expect([name, path, taken[path]]).toEqual([name, path, fresh[path]]); }
      }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 300000);
});
