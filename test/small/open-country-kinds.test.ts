import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { RegionAnimals } from '../../src/world/region-animals';
import { RegionEcology } from '../../src/world/region-ecology';
import { RegionGrowth } from '../../src/world/region-growth';
import { WorldAssembler } from '../../src/world/world-assembler';

// Kinds of the bestiary placed by their records in the open country (OR-11105: "Each kind stands in some ground's
// table by what lives there"): one whose record says where it lives and how common it is, and that lets a company be,
// is seen on that ground in drawn countries, standing only where the ground is. Read from the countries' own lines
// (RegionAnimals), a country drawn with no world; the seeds are countries that draw the kind, found by reading sixty.
interface Sighting { kind: string; grounds: Set<string> }
const drawn = new Map<string, Sighting[]>();
const sightings = (seed: string): Sighting[] => {
  if (!drawn.has(seed)) {
    const region = WorldAssembler.region(seed, [0, 0]);
    drawn.set(seed, RegionAnimals.lines(region).flatMap(l => {
      const m = /at t(\d+) .*Species (\w+)\./.exec(l);
      return m ? [{ kind: m[2]!, grounds: RegionGrowth.habitats(region, [Number(m[1])]) }] : [];
    }));
  }
  return drawn.get(seed)!;
};
// Each sighting of a kind over some countries, as the grounds of its record that the stretch has.
const stands = (kind: string, seeds: readonly string[]): string[][] => seeds.flatMap(sightings)
  .filter(s => s.kind === kind).map(s => Canon.creature(kind).habitats!.filter(h => s.grounds.has(h)));
const seen = (...grounds: string[]) => RegionEcology.seen(new Set(grounds)).map(([id]) => id);

describe('kinds placed in the open country by their records', () => {
  // The Hesper Fells' three (the pass-marmot, the ridge-goat, the bone-kite) had no ground written: none was drawn.
  it('the pass-marmot, the ridge-goat and the bone-kite are seen on the heights, and nowhere else', () => {
    const three = ['pass_marmot', 'ridge_goat', 'bone_kite'];
    expect(seen('heights')).toEqual(expect.arrayContaining(three));
    expect(seen('wood', 'meadow', 'fen', 'heath', 'fells', 'river', 'sea').filter(id => three.includes(id))).toEqual([]);
    for (const [kind, seeds] of [['pass_marmot', ['k3', 'k11']], ['ridge_goat', ['k34', 'k45']],
      ['bone_kite', ['k1', 'k34']]] as const) {
      const found = stands(kind, seeds);
      expect([kind, found.length > 0, found.every(g => g.join() === 'heights')]).toEqual([kind, true, true]);
    }
  });
});
