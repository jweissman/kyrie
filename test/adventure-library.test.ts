import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Countries } from '../src/world/countries';
import { SceneTexts } from '../src/cli/scene-texts';
import { WorldGrid } from '../src/world/world-grid';
import { Borders } from '../src/world/land/borders';
import { RegionActs } from './support/region-acts';

// One continuing world holds every authored adventure (Mission 16's XIII). Where each lies is decided by the seed
// before anyone goes anywhere: the first country's marches lead where its folk have always said, and every other
// authored country lies further out, beyond a country drawn from the seed that is the way into no other. Its word is
// had where it is entered, and a country nearer in; beyond any other march toward it, there is no road over.
describe('a world of every adventure', () => {
  it('places every authored country, each beside a country it may lie beside, and walls none in', () => {
    for (const seed of ['wren', 'thorn', 'a1', 'b2', 'g7', 'kin', 'mere', 'cov13']) {
      const first = WorldGrid.drawn(seed, 0, 0).terrain, plan = Countries.plan(seed, first);
      // Every country beyond a march somewhere; the provinces are parts of the first country (Mission 18).
      expect([...plan.values()].map(c => c.id).sort()).toEqual(Countries.marches.map(c => c.id).sort());
      const ways = [...plan].map(([cell, c]) => WorldGrid.id(...WorldGrid.next(WorldGrid.at(cell)!,
        Borders.opposite[c.side])));
      for (const [i, [, c]] of [...plan].entries()) {
        const way = ways[i]!;
        expect(plan.has(way)).toBe(false);
        expect(c.beside).toContain(way === 'region' ? first : WorldGrid.drawn(seed, ...WorldGrid.at(way)!).terrain);
      }
      // The first country leads into as many as its folk ever told of; every other is the way into one at most.
      expect(new Set(ways.filter(w => w !== 'region')).size).toBe(ways.filter(w => w !== 'region').length);
      // The first ring as it always was: what fits beyond each march of the first country.
      for (const side of Borders.sides) {
        const told = Countries.fits(first, side, () => false, seed);
        expect(plan.get(WorldGrid.id(...WorldGrid.next([0, 0], side)))?.id).toBe(told?.id);
      }
    }
  }, 60000);

  // Whether a country is in the world already is known by an entity only it has: The Patient Star's tally made the
  // frontier think What Tessary Owes placed once the Ghessil Uplands were (the library tour, wren).
  it('knows each country by an entity no other adventure declares', () => {
    const declared = /^\s*(?:Person|Place|Thing|Item|Entity|Company|Hazard|Passage|Discovery)\s+(\w+)\b/gm;
    const by = new Map<string, Set<string>>();
    for (const c of Countries.list) {
      const dir = `data/adventures/${c.bundle.split('/')[0]}`;
      // Its scene scripts read as the Kyr they lower to (OR-5632) as far as what they declare (OR-8411: every page's
      // play lowered had been 28 s of a busy shard's 30), its .kyr as written.
      for (const text of SceneTexts.declared(dir, '.')) {
        for (const m of text.matchAll(declared)) {
          by.set(m[1]!, new Set([...by.get(m[1]!) ?? [], c.id]));
        }
      }
    }
    // A marker is no difficulty, which only a page's check declares (and SceneTexts.declared does not read).
    expect(Countries.list.filter(c => c.marker.startsWith('dc_'))).toEqual([]);
    expect(Countries.list.map(c => [c.id, [...by.get(c.marker) ?? []]]))
      .toEqual(Countries.list.map(c => [c.id, [c.id]]));
  });

  // One country, every adventure in it (Mission 18's Gate B): each a province of the first country, its way in on the
  // country's own land with a road to it from a town, and told of in every town: read from the world as assembled,
  // what its region declares (OR-8414: begun, and a province gone into, it had been 16.7 s of the file's 21; going in
  // by the road is thrume-placed's, as each placed adventure's is its own).
  it('holds every adventure as a province of the first country, each told of in its towns', async () => {
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    expect(w.report.region.provinces!.map(p => p.country).sort()).toEqual(Countries.list.map(c => c.id).sort());
    expect(Countries.marches).toEqual([]);
    const acts = RegionActs.declared(w.source);
    for (const country of Countries.list.filter(x => x.rumour)) {
      expect(acts.some(id => id.startsWith(`gate_${country.id}_beyond_told_`)), country.id).toBe(true);
    }
  }, 60000);
});
