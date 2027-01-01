import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { ItemPipeline } from '../../scripts/census/item-pipeline';

// The catalog's things through their pipeline (the owner, 24 December: defined, usable, aligned, placed, useful,
// integrated; OR-9860): each stage's count only rises (ratchets.json's item-pipeline.<stage>), and the census reads
// what it says of the owner's own examples.
// The cooking pot had been counted as asked for by a story's telling of a lead-pot, its front matter's sentence in
// brackets read as a condition; written over more lines it is not (OR-11118). A meal asks for it now
// (test/small/gear-carries).
describe('the things of the catalog, defined to integrated', () => {
  const readings = ItemPipeline.read(), of = (id: string) => readings.find(r => r.id === id)!.stages;
  it('holds each stage at its count or above', () => {
    const kept = Ratchets.read('ratchets.json'), counts = ItemPipeline.counts(readings);
    for (const stage of ItemPipeline.stages) { expect(counts[stage]).toBeGreaterThanOrEqual(kept[`item-pipeline.${stage}`]!.value); }
  });
  it('counts a room tier as placement without inventing a story or a use', () => {
    expect(readings.find(r => r.id === 'staff_of_the_necromancer')!.named).toContain('generation/deep/mint.json');
    const staff = readings.find(r => r.id === 'staff_of_the_anchor')!;
    expect(staff.named).toEqual([]);
    expect(staff.tiers).toEqual(['legendary']);
    expect(staff.stages).toContain('useful');
    expect(staff.stages).not.toContain('integrated');
    for (const id of ['scroll_of_dispel_magic', 'wand_of_lightning', 'ring_of_fire_resistance',
      'scroll_of_resist_energy', 'scroll_of_protection_from_energy', 'scroll_of_water_breathing',
      'scroll_of_darkvision', 'scroll_of_death_ward', 'scroll_of_freedom_of_movement']) {
      expect(readings.find(r => r.id === id)!.named).toContain('generation/town/chest.json');
      expect(of(id)).toContain('useful');
    }
    expect(of('wand_of_wonder')).toContain('useful');
    for (const id of ['boots_of_speed', 'boots_of_levitation', 'ring_of_invisibility']) {
      expect(of(id)).toContain('useful');
    }
    expect(readings.find(r => r.id === 'box')!.tiers).toEqual([]);
    // Everything has its place but what is worn in the hall alone as yet, neither sold nor found (OR-14301,
    // OR-14307), and the charms of a spell's socket (OR-14297).
    expect(readings.filter(r => !r.named.length && !r.tiers.length).map(r => r.id))
      .toEqual(['suit_of_wood', 'rams_horn', 'long_needle', 'looking_glass', 'greater_boots_of_speed',
        'cloak_of_swiftness']);
  });
  it("reads the owner's examples as they stand", () => {
    // Sold and named, and nothing in the rules does anything with them.
    for (const id of ['manacles', 'tunic', 'soap']) {
      expect(of(id)).toEqual(['defined', 'placed']);
    }
    // A waterskin, boots and gloves have their uses now (OR-13536).
    for (const id of ['waterskin', 'boots', 'gloves']) { expect(of(id)).toContain('useful'); }
    // A cloak is worn, and turns a point of cold (test/small/gear-worn).
    expect(of('cloak')).toContain('useful');
    // Flint and steel strikes the flame a change asks for (its `serves`: test/small/gear-serves).
    expect(of('flint_and_steel')).toContain('useful');
    // A ladder aids a climb and is asked for; an instrument is played: integrated.
    expect(of('ladder')).toContain('integrated');
    expect(of('musical_instrument')).toContain('integrated');
    // Caltrops are scattered under a foe in a fight (test/small/gear-thrown): useful by their use. A story's flag
    // named like the thing is still not the thing (sallowfield's caltrops(party)): nothing is read as asking for them.
    expect(of('caltrops')).toContain('useful');
    expect(readings.find(r => r.id === 'caltrops')!.asked).toEqual([]);
  });
});
