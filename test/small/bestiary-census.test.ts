import { describe, expect, it } from 'bun:test';
import { BestiaryCensus } from '../../scripts/bestiary-census';

// The bestiary census's ratchet (scripts/bestiary-census.ts; the owner, 29 November: "is there a variant for each
// terrain; are there variants spanning the scale of challenge?"): the habitats no variation of the country is laid on,
// the definitions whose names bake a variation into a kind (an old_lion where a lion is laid with elder) and the
// variations met nowhere may only fall; the variations a Deem hint lays and the kinds whose challenge reaches three
// level bands with the axis of challenge may only rise. Written again by `bun scripts/bestiary-census.ts --write`.
describe('the bestiary census', () => {
  const census = BestiaryCensus.read(), now = BestiaryCensus.ratchet(census);
  it('is no worse than its ratchet', () => {
    expect(BestiaryCensus.worse(now)).toEqual([]);
  });
  it('orders every kind of the catalog by the nine orders, or as a people', () => {
    const orders = new Set(Object.values(census.terrain).flatMap(row => Object.keys(row)));
    expect([...orders].every(o => ['Aberration', 'Beast', 'Celestial', 'Construct', 'Demon', 'Dragon', 'Elemental',
      'Fey', 'Spirit/Undead', 'People'].includes(o))).toBe(true);
  });
  it('reads a ratchet worse when a count that may only fall rises', () => {
    expect(BestiaryCensus.worse({ ...now, compounds: now.compounds + 1 }, now)).toHaveLength(1);
    expect(BestiaryCensus.worse({ ...now, hinted: now.hinted - 1 }, now)).toHaveLength(1);
  });
});
