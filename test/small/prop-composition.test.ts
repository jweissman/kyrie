import { expect, test } from 'bun:test';
import { Inventory } from '../../scripts/props/inventory';

// A piece drawn in a room with no role or material named for it (scripts/props/composition.ts) is refused by whoever
// reads the inventory, which the night's specs alone did: the waterwheel, put in on 1 January, was one.
test('every piece of the inventory has its role and its material', () => {
  expect(Inventory.all().filter(i => !i.role || (i.group === 'fixture' && !i.material)).map(i => i.id)).toEqual([]);
});
