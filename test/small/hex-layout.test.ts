import { describe, expect, it } from 'bun:test';
import { HexLayout, type Point } from '../../src/topology/hex-layout';
import type { PlaceGraph } from '../../src/topology/place-graph';

// Where a hex's places stand, from its ways alone (DR-315, DR-380): the entry in the middle, each place further out the
// longer its walk, none on another, and a side of the hex on the rim on the side it lies.
const way = (a: string, b: string, minutes: number) => ({ id: `${a}_${b}`, a, b, kind: 'path', minutes });
const graph: PlaceGraph = { entry: 'town', places: ['town', 'mill', 'wood', 'stones', 'deep', 'fold', 'edge'].map(id => ({ id, depth: 0 })),
  ways: [way('town', 'mill', 5), way('town', 'wood', 20), way('wood', 'stones', 30), way('wood', 'deep', 40),
    way('town', 'fold', 600), way('fold', 'edge', 600)] };
const sides = new Map([['fold', 0], ['edge', 0]]);
const out = ([x, y]: Point) => Math.hypot(x - 0.5, y - 0.5);
describe('the places of a hex', () => {
  const at = HexLayout.lay(graph, sides);
  it('stand further out the longer the walk, about the entry in the middle, inside the square', () => {
    expect(at.get('town')).toEqual([0.5, 0.5]);
    const far = ['mill', 'wood', 'stones', 'deep'].map(id => out(at.get(id)!));
    expect(far).toEqual(far.toSorted((a, b) => a - b));
    for (const [x, y] of at.values()) { expect(Math.min(x, y, 1 - x, 1 - y)).toBeGreaterThan(0.03); }
  });
  it('stand apart from each other', () => {
    const all = [...at.values()];
    const near = all.flatMap((a, i) => all.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1])));
    expect(Math.min(...near)).toBeGreaterThan(0.05);
  });
  it('have a known side on the rim, the way it lies, and the same answer each time', () => {
    expect(at.get('edge')).toEqual([0.96, 0.5]);
    expect(at.get('fold')![0]).toBeGreaterThan(0.7);
    expect([...HexLayout.lay(graph, sides)]).toEqual([...at]);
  });
});
