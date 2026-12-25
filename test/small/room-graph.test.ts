import { describe, expect, it } from 'bun:test';
import { RoomGraph } from '../../src/world/compose/room-graph';

// The quickest way from somewhere to every room it reaches, over numbers (RegionWays): nearest first, a room reached
// by a longer way first settled by the shorter, and from several places at once, each room's time from the nearest.
describe('a region\'s ways as numbers', () => {
  const edges = new Map([['a', [{ to: 'c', ticks: 2 }, { to: 'b', ticks: 2 }, { to: 'd', ticks: 9 }]],
    ['b', [{ to: 'd', ticks: 1 }]], ['c', [{ to: 'a', ticks: 2 }]]]);
  const reached = (from: string[]) => {
    const graph = new RoomGraph(['a', 'b', 'c', 'd', 'e'], edges), out: Record<string, number> = {};
    graph.reach(from.map(f => graph.of(f)), (n, t) => { out[graph.names[n]!] = t; });
    return out;
  };
  it('reaches each room by its least time, and no room there is no way to', () => {
    expect(reached(['a'])).toEqual({ a: 0, c: 2, b: 2, d: 3 });
    expect(reached(['b'])).toEqual({ b: 0, d: 1 });
    expect(reached(['e'])).toEqual({ e: 0 });
  });
  it('from several places, times each room from the nearest of them', () => {
    expect(reached(['c', 'b'])).toEqual({ c: 0, b: 0, d: 1, a: 2 });
  });
});
