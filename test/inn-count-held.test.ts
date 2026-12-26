import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleBundle } from '../src/campaign/module-bundle';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { WorldAssembler } from '../src/world/world-assembler';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { Composition, type Composed } from '../src/world/compose/composition';
import { RegionRumours } from '../src/world/region-rumours';

// What an inn's count of the old places round its town says of a place a kit's band has made its own (FH-24). a1's
// inn had named the raiders' hold (Seolforfyrd then, Shadowrest now) as one more old place nobody with sense goes to:
// the count was written with the country, before the frontier's kits were placed in it, so it could not know who
// was there. The kits are placed now as the campaign places them when it loads (the same seed, the country as its
// writers declare it: RegionHeld), and the count said as the country is filed after, with the words the kit gives the
// place it claims (data/kits/raider-hold/kit.json, told). That composition is the one the campaign loads with
// (Composition.keep), and one made afresh at load, against the country's files, places every kit where it did, so what
// the inn says agrees with what the country holds.
class Count {
  // Each town's count, as its region's files say it: the old places it names, said whole.
  static said(w: { source: unknown }): string[] {
    const files = (w.source as { files: Map<string, string> }).files;
    return [...files].filter(([k]) => /\/region\/[^/]*\.kyr$/.test(k))
      .flatMap(([, text]) => [...text.matchAll(/counts them off on a hand\. '([^']*)'/g)].map(m => m[1]!));
  }
}
describe('an inn\'s count of the old places round its town', () => {
  it('says whose hold a place is, where a kit\'s band has made it theirs, and of no other', async () => {
    const seen: string[] = [];
    for (const seed of ['a1', 'kite']) {
      const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'debt',
        party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
      // The composition the assembler made to write the count, taken by the first campaign to load; a second composes
      // its own, against the country as written with the count, and places every kit where the first did.
      const composed = Composition.of(await ModuleBundle.campaign(w.path, w.source as never,
        CanonVocabulary.context(), seed))!;
      const again = Composition.of(await ModuleBundle.campaign(w.path, w.source as never,
        CanonVocabulary.context(), seed))!;
      expect(again).not.toBe(composed);
      expect(JSON.stringify(again.placements)).toBe(JSON.stringify(composed.placements));
      const sites = new Map(w.report.region.sites.map(s => [s.id, s.name]));
      const counts = Count.said(w), held = composed.placements.flatMap(p => p.told ? [p.told] : []);
      expect(held.length).toBeGreaterThan(0);
      for (const t of held) {
        const name = sites.get(t.place.replace(/^.*__/, ''))!;
        const naming = counts.filter(c => c.includes(`${name}: `));
        expect(naming.length).toBeGreaterThan(0);
        for (const c of naming) { expect(c).toMatch(new RegExp(`${name}: [^.]*, ${t.says}\\.`)); }
        seen.push(t.says);
      }
      const holds = held.map(t => sites.get(t.place.replace(/^.*__/, ''))!);
      for (const c of counts) {
        const told = c.split('. ').filter(x => / their hold$/.test(x)).map(x => x.split(':')[0]!);
        expect(told.filter(n => !holds.includes(n))).toEqual([]);
      }
    }
    expect(seen.some(s => s.includes('hobs'))).toBe(true);
    expect(seen.some(s => s.includes('outlaws'))).toBe(true);
  }, 120000);
});

// Ten countries, each with its kits placed both ways (OR-11296): as it is assembled, against its rooms and ways as its
// writers declare them; and as a campaign loaded from its files places them, against its module read back. The same to
// the letter: who and what is bound, the commitments in their order, the slots and what was weighed for each, the
// modules, and what an inn's last count says of a place a kit has made its own (a count of placements alone would miss
// one keeper put for another). None of the ten refuses a kit of its own, so each is asked for one more that no place
// can hold, refused for the same reason both ways; and s0 again from the oubliette, whose rooms are said as Kyr, as
// every stock opening's are. About half a minute: CI's suite and the night's; its fragment is
// test/small/typed-placement.
const seeds = ['s0', 'a1', 'kite', 'iscoed', 's22', 'wren', 'thorn', 'mere', 'ember', 'kahitude'];
const from = [...seeds.map(seed => [seed, 'a wanderer', { origin: 'wanderer' }] as const),
  ['s0', 'the oubliette', { opening: 'oubliette' }] as const];
const impossible = JSON.stringify({ version: 1, id: 'nowhere', name: 'nowhere', about: 'A hold ten days from every road.',
  slots: { road: { is: 'waypoint(?road)', requires: ['onRoad(?road)'] },
    hold: { is: 'waypoint(?hold)', requires: ['hours(?road, ?hold) >= 240'] } },
  provides: ['holds(@band, ?hold)'], claims: ['hold'], modules: [] });
const said = ({ ledger, trace, ...rest }: Composed) => ({ ...rest, commitments: ledger.commitments, ways: ledger.ways,
  trace: trace.entries });
type Given = Parameters<typeof Composition.expand>;

describe('a drawn country\'s kits, placed as it is written and as it is read back', () => {
  const same = 'are the same in %s from %s, and one that no place can hold is refused for the same reason';
  it.each(from)(same, async (seed, _, start) => {
    const expand = spyOn(Composition, 'expand');
    try {
      const { source, report } = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { ...start,
        party: [{ name: 'Wren', raceId: 'human', classId: 'warrior' }] });
      expect(expand).toHaveBeenCalledTimes(1);
      const [entries, { country, ...at }] = expand.mock.calls[0] as Given;
      const typed = said(await (expand.mock.results[0]!.value as Promise<Composed>));
      // (Its modules are the very requests it was given: read back, the campaign's own.)
      const read = said(await Composition.expand(entries, { ...at, source }));
      expect(country!.places.length).toBeGreaterThan(300);
      expect(read).toEqual(typed);
      // The inn's count, as the country was filed with it: each place a kit made its own that an inn tells of.
      const counted = RegionRumours.counted(report.region), told = read.placements.flatMap(p => p.told ? [p.told] : [])
        .map(t => [t.place.replace(/^.*__/, ''), t.says]).filter(([place]) => counted.has(place!));
      expect(report.region.told).toEqual(Object.fromEntries(told) as Record<string, string>);
      const files = [...(source as OverlayBundleSource).written].filter(([p]) => p.includes('/region/')).map(([, t]) => t);
      for (const [, says] of told) { expect(files.some(t => t.includes(says!))).toBe(true); }
      const more = [...entries, { id: 'nowhere', kit: at.source.resolve('w/nowhere.json'), optional: true }];
      const and = (s: Given[1]['source']) => new OverlayBundleSource(s, { 'w/nowhere.json': impossible });
      const [a, b] = [said(await Composition.expand(more, { ...at, source: and(at.source), country: country! })),
        said(await Composition.expand(more, { ...at, source: and(source) }))];
      expect(b).toEqual(a);
      expect(a.refused).toEqual([...typed.refused,
        { id: 'nowhere', reason: 'nowhere#nowhere: nothing can be hold: every candidate fails a requirement' }]);
    } finally { expand.mockRestore(); }
  }, 60000);
});
