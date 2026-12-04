import { describe, expect, it } from 'bun:test';
import { RoomGraph } from '../../src/world/compose/room-graph';

// The quickest way from a room to every room it reaches, over numbers (Geography.distances): nearest first, and of
// rooms as near, the one this search saw first; a room reached by a longer way first is settled by the shorter.
describe('a region\'s ways as numbers', () => {
  const edges = new Map([['a', [{ to: 'c', ticks: 2 }, { to: 'b', ticks: 2 }, { to: 'd', ticks: 9 }]],
    ['b', [{ to: 'd', ticks: 1 }]], ['c', [{ to: 'a', ticks: 2 }]]]);
  const reached = (graph: RoomGraph, from: string) => {
    const out: [string, number][] = [];
    graph.reach(graph.of(from), (n, t) => out.push([graph.names[n]!, t]));
    return out;
  };
  it('reaches the nearest first, ties in the order seen, each by its least time', () => {
    const graph = new RoomGraph(['a', 'b', 'c', 'd', 'e'], edges);
    expect(reached(graph, 'a')).toEqual([['a', 0], ['c', 2], ['b', 2], ['d', 3]]);
    expect(reached(graph, 'b')).toEqual([['b', 0], ['d', 1]]);
    expect(reached(graph, 'e')).toEqual([['e', 0]]);
  });
});
