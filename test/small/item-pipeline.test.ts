import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { ItemPipeline } from '../../scripts/census/item-pipeline';

// The catalog's things through their pipeline (the owner, 24 December: defined, usable, aligned, placed, useful,
// integrated; OR-9860): each stage's count only rises (ratchets.json's item-pipeline.<stage>), and the census reads
// what it says of the owner's own examples.
// 24 December (OR-11118): four of the counts are one less, usable, aligned, useful and integrated. The cooking pot had
// been counted as asked for by a story's telling of a lead-pot, its front matter's sentence in brackets read as a
// condition; written over more lines it is not, and nothing has ever asked for the pot.
describe('the things of the catalog, defined to integrated', () => {
  const readings = ItemPipeline.read(), of = (id: string) => readings.find(r => r.id === id)!.stages;
  it('holds each stage at its count or above', () => {
    const kept = Ratchets.read('ratchets.json'), counts = ItemPipeline.counts(readings);
    for (const stage of ItemPipeline.stages) { expect(counts[stage]).toBeGreaterThanOrEqual(kept[`item-pipeline.${stage}`]!.value); }
  });
  it("reads the owner's examples as they stand", () => {
    // Sold and named, and nothing in the rules does anything with them.
    for (const id of ['manacles', 'waterskin', 'boots', 'gloves']) {
      expect(of(id)).toEqual(['defined', 'placed']);
    }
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
