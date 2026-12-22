import { describe, expect, it } from 'bun:test';
import { ComputedRelations, World, type Module } from 'kyr-lang';

// Someone is within an area when they stand in a place of it, however deep; and a place is within an area it is, or
// is a place of (the Grand Tour's 11: within(?room, collegium) had held of no room).
describe('within', () => {
  it('holds of someone in a place of the area, of a place of it, and of the area itself', () => {
    const entities = [{ id: 'collegium', type: 'place', name: 'the Collegium', space: { kind: 'building' } },
      { id: 'hall', type: 'place', name: 'the hall', space: { kind: 'room', parent: 'collegium' } },
      { id: 'quad', type: 'place', name: 'the quad', space: { kind: 'room' } },
      { id: 'tench', type: 'group', name: 'Threlkeld' }];
    const m = { entities, relations: [{ name: 'at', types: ['group', 'place'], exclusive: true }], measures: [],
      queries: [], initial: [] } as unknown as Module;
    const world = new World(m, { relations: [{ kind: 'call', name: 'at', args: ['tench', 'hall'] }], measures: [] });
    expect(['tench', 'hall', 'collegium', 'quad'].map(x =>
      ComputedRelations.test(world, { kind: 'call', name: 'within', args: [x, 'collegium'] }))).toEqual([true, true, true, false]);
  });
});
