import { describe, expect, it } from 'bun:test';
import { ArenaSomething } from '../../web/arenas/arena-something';
import type { Arena, Standing } from '../../web/arenas/arena-types';

// The things of a life on the floor that it is walked on (OR-14448).
describe('a thing of a life, stood before', () => {
  const arena = { stands: [{ id: 'before_bridge', at: [10, 10], facing: 2 }, { id: 'before_mill_wheel', at: [20, 10], facing: 2 }],
    things: [{ id: 'bridge', name: 'the bridge', says: ['One cart wide.'], rows: [{ row: 'a', label: 'Lean' }, { row: 'b', label: 'Spit' }] },
      { id: 'mill_wheel', name: 'the mill\'s wheel', says: [], rows: [] }],
    parts: [{ id: 'mill_room', at: [18, 8, 4, 4] }] } as unknown as Arena;
  const made = { name: 'village/mill_wheel', of: 'mill_wheel' } as unknown as Standing;
  it('is the record\'s own where that has it, and is where it is stood before where not', () => {
    expect(ArenaSomething.by(arena, [made], [20.5, 10])).toBe(made);
    expect(ArenaSomething.by(arena, [made], [10.5, 10.5])?.name).toBe('bridge');
    expect(ArenaSomething.by(arena, [made], [14, 10])).toBeUndefined();
  });
  it('has every row that the life has for it, and no others', () => {
    const use = (at: number) => ArenaSomething.use(arena.things![at]!, 'x');
    expect([use(0).verb, use(0).more?.map(m => m.verb), use(1).verb]).toEqual(['Lean', ['Spit'], undefined]);
  });
  it('is in the part of the arena that the life has it in', () => {
    expect([ArenaSomething.part(arena, [19, 9]), ArenaSomething.part(arena, [10, 10])]).toEqual(['mill_room', undefined]);
  });
});
