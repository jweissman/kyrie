import { describe, expect, test } from 'bun:test';
import { ArenaLeads } from '../web/arenas/arena-leads';
import { ArenaTreads } from '../web/arenas/arena-treads';
import type { Arena } from '../web/arenas/arena-types';

const steps = { at: [10, 4, 5, 2], side: 0 } as const, through = [10.8, 4, 4.2, 2] as const;
const arena = (way: object): Arena => ({ spawns: [{ id: 'stair', at: [9, 5], facing: 2, through, steps,
  to: { arena: 'under', way: 'up' }, ...way }] }) as unknown as Arena;

describe('the stairs of a plain floor', () => {
  test('whoever goes down one is seen lower step by step, and is hidden from its near edge on', () => {
    const treads = new ArenaTreads(arena({})), down = (row: number): number => row * 30;
    const rows = [9.5, 10.5, 11.5, 12.5, 13.5, 14.5].map(x => treads.seen([x, 5])[1]);
    expect(rows[0]).toBe(5);
    expect(rows).toEqual([...rows].sort((a, b) => a - b));
    expect(new Set(rows).size).toBe(6);
    const on = treads.of([13.5, 5], down)!;
    expect(on.edge).toBeCloseTo(176.7);
    expect(on.dark).toBeGreaterThan(treads.of([11, 5], down)!.dark);
    expect(treads.of([9.5, 5], down)).toBeUndefined();
  });

  test('whoever goes up one is seen higher, and nothing hides them', () => {
    const treads = new ArenaTreads(arena({ up: true })), on = treads.of([13, 5], row => row)!;
    expect(treads.seen([13, 5])[1]).toBeLessThan(4.5);
    expect([on.edge, on.dark]).toEqual([undefined, 0]);
  });

  test('a stair down takes nobody off until the floor is over their shoulders', () => {
    const leads = (way: object): ArenaLeads => new ArenaLeads(arena(way), () => true);
    expect(leads({}).at([13.2, 5], false)).toBeUndefined();
    expect(leads({}).at([14.4, 5], false)?.id).toBe('stair');
    expect(leads({ up: true }).at([13.2, 5], false)?.id).toBe('stair');
  });
});
