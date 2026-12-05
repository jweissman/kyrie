import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { ItemKnown } from '../../src/presentation/item-known';

// OR-7709 (the owner, 6 December: "Why does Arranis's House have a 'scythe'? … It might at least be nice to say
// 'scythe — used for farming'"): a thing says beside its name the catalog's own fact of what it is for, never a meter.
// The census counts the kinds the engine knows no use for, a gap filed (OR-7790) rather than prose invented; it may
// only fall. The reference town's things are held in test/features/world/the-tally-board.pin.test.ts.
const census = 112;
describe('Things say their use', () => {
  it('a scythe is a polearm for fighting; a torch a light; a crowbar says nothing the engine does not know', () => {
    const cat = ItemCatalog.canon as unknown as ItemCatalog;
    expect(ItemKnown.use(cat, 'scythe')).toBe('a polearm, for fighting');
    expect(ItemKnown.use(cat, 'torch')).toBe('a light, burned in the using');
    expect(ItemKnown.use(cat, 'thieves_tools')).toBe('a tool of lockwork and trapwork');
    expect(ItemKnown.use(cat, 'crowbar')).toBeUndefined();
    expect(cat.ids.filter(k => !ItemKnown.use(cat, k)).length).toBeLessThanOrEqual(census);
  });
});
