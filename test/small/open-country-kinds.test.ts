import { afterEach, describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import type { Species } from '../../src/rules/catalog-schema';
import { RegionAnimals } from '../../src/world/region-animals';
import { RegionEcology } from '../../src/world/region-ecology';
import { RegionGrowth } from '../../src/world/region-growth';
import { WorldAssembler } from '../../src/world/world-assembler';

// Kinds of the bestiary placed by their records in the open country (OR-11105: "Each kind stands in some ground's
// table by what lives there"): one whose record says where it lives and how common it is, and that lets a company be,
// is seen on that ground in drawn countries, standing only where the ground is. Read from the countries' own lines
// (RegionAnimals), a country drawn with no world; the seeds are countries that draw the kind, found by reading sixty.
interface Sighting { kind: string; cell: number; grounds: Set<string> }
const read = (seed: string): Sighting[] => {
  const region = WorldAssembler.region(seed, [0, 0]);
  return RegionAnimals.lines(region).flatMap(l => {
    const m = /at t(\d+) .*Species (\w+)\./.exec(l);
    return m ? [{ kind: m[2]!, cell: Number(m[1]), grounds: RegionGrowth.habitats(region, [Number(m[1])]) }] : [];
  });
};
const drawn = new Map<string, Sighting[]>();
const sightings = (seed: string): Sighting[] => drawn.get(seed) ?? drawn.set(seed, read(seed)).get(seed)!;
// Each sighting of a kind over some countries, as the grounds of its record that the stretch has.
const stands = (kind: string, seeds: readonly string[]): string[][] => seeds.flatMap(sightings)
  .filter(s => s.kind === kind).map(s => Canon.creature(kind).habitats!.filter(h => s.grounds.has(h)));
const seen = (...grounds: string[]) => RegionEcology.seen(new Set(grounds)).map(([id]) => id);

const added: string[] = [];
afterEach(() => { for (const id of added.splice(0)) { delete (Canon.species as Record<string, Species>)[id]; } });

describe('kinds placed in the open country by their records', () => {
  // Each kind is drawn for a stretch by a key of its own (Draw.race, as the land's chains are: OR-10361). Drawn from
  // one stream over the list of kinds, five kinds added to the records had moved 168 of 450 sightings of nineteen
  // countries, 130 of them from one old kind to another.
  it('an animal added to the records is seen where it wins a stretch, and moves no other sighting', () => {
    const seeds = ['k1', 'k2', 'k3', 'k4'], before = seeds.map(read);
    (Canon.species as Record<string, Species>).wood_pipit = { name: 'Wood pipit', type: 'beast', kind: 'animal',
      description: 'A small streaked bird of the wood\'s floor.', looks: 'A small streaked brown bird, walking.',
      statistics: { attributes: 'rolled', hitDie: 2, primary: 'dexterity', weapon: 'beak' }, abilities: ['flee'],
      habitats: ['wood'], abundance: 3, source: { kyr: true } } as unknown as Species;
    added.push('wood_pipit');
    const after = seeds.map(read), moved = after.flatMap((country, i) => country.filter((s, n) =>
      s.kind !== before[i]![n]!.kind || s.cell !== before[i]![n]!.cell));
    expect(after.map(c => c.length)).toEqual(before.map(c => c.length));
    expect(moved.length).toBeGreaterThan(3);
    expect(moved.filter(s => s.kind !== 'wood_pipit' || !s.grounds.has('wood'))).toEqual([]);
  });
  // The Hesper Fells' three (the pass-marmot, the ridge-goat, the bone-kite) had no ground written: none was drawn.
  it('the pass-marmot, the ridge-goat and the bone-kite are seen on the heights, and nowhere else', () => {
    const three = ['pass_marmot', 'ridge_goat', 'bone_kite'];
    expect(seen('heights')).toEqual(expect.arrayContaining(three));
    expect(seen('wood', 'meadow', 'fen', 'heath', 'fells', 'river', 'sea').filter(id => three.includes(id))).toEqual([]);
    for (const [kind, seeds] of [['pass_marmot', ['k11', 'k56']], ['ridge_goat', ['k4', 'k34']],
      ['bone_kite', ['k22', 'k34']]] as const) {
      const found = stands(kind, seeds);
      expect([kind, found.length > 0, found.every(g => g.join() === 'heights')]).toEqual([kind, true, true]);
    }
  });
  // The Isle of Sarn's small kinds (the fern-runner, the glide-lizard, the stilt-runner, the dawn-piper, the
  // mud-skimmer), each on the ground its record's own words give it: the undergrowth, the crowns, the plain, the delta.
  it('the small beasts of the lost country are seen in the woods, on the meadows and by the sea', () => {
    const wood = ['fern_runner', 'glide_lizard'], meadow = ['stilt_runner', 'dawn_piper'];
    expect(seen('wood').filter(id => [...wood, ...meadow, 'mud_skimmer'].includes(id))).toEqual(wood);
    expect(seen('meadow').filter(id => [...wood, ...meadow, 'mud_skimmer'].includes(id))).toEqual(meadow);
    expect(seen('sea')).toContain('mud_skimmer');
    for (const [kind, seeds] of [['fern_runner', ['k2', 'k8']], ['glide_lizard', ['k3', 'k10']],
      ['stilt_runner', ['k9', 'k13']], ['dawn_piper', ['k5', 'k17']], ['mud_skimmer', ['k5', 'k16']]] as const) {
      const found = stands(kind, seeds);
      expect([kind, found.length > 1, found.every(g => g.length > 0)]).toEqual([kind, true, true]);
    }
  });
});
