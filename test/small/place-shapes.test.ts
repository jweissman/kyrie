import { describe, expect, it } from 'bun:test';
import { PlaceShapes } from '../../scripts/place-shapes';
import type { GraphWay, PlaceGraph } from '../../src/topology/place-graph';
import { ShapeReading } from '../../src/topology/shape-reading';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The first hex and the deep under it as places and ways, with no position in either (DR-380's first slice), and what
// shapes they are: held on ten seeds, before anything is drawn by its shape (OR-10896), so that dead ends, the way home
// and what is walked twice may only grow fewer, and ways round only more. Countries drawn and their lines written; no
// world assembled.
const way = (a: string, b: string, minutes: number, more: Partial<GraphWay> = {}): GraphWay =>
  ({ id: `${a}_${b}`, a, b, kind: 'tunnel', minutes, ...more });
const graph = (ways: GraphWay[]): PlaceGraph => ({ entry: 'mouth', ways,
  places: [...new Set(ways.flatMap(w => [w.a, w.b]))].map(id => ({ id, depth: id === 'den' ? 2 : 1 })) });
describe('the shape of a graph of places', () => {
  it('of a line with a stub, is a dead end and a way home by the way in', () => {
    const line = [way('mouth', 'hall', 2), way('hall', 'side', 2), way('hall', 'den', 5)];
    expect(ShapeReading.of(graph(line))).toEqual({ places: 4, deadEnds: 2, loops: 0, deepest: 'den',
      inMinutes: 7, inWays: 2, homeMinutes: 7, homeWays: 2, homeAgain: 2, madeMinutes: 7, madeWays: 2,
      allWays: 6, allAgain: 3 });
  });
  it('of a loop with a short way back, is home by ground not walked before', () => {
    const loop = [way('mouth', 'hall', 2), way('hall', 'den', 5), way('den', 'mouth', 3, { oneWay: true })];
    expect(ShapeReading.of(graph(loop))).toMatchObject({ deadEnds: 0, loops: 1, inMinutes: 7, homeMinutes: 3,
      homeWays: 1, homeAgain: 0, allWays: 3, allAgain: 0 });
  });
  it('counts a way the company makes once it is made, and two ways between the same places as no way round', () => {
    const roped = [way('mouth', 'hall', 9), way('hall', 'den', 9), way('mouth', 'hall', 30, { id: 'round' }),
      way('mouth', 'den', 4, { opens: 'made' })];
    expect(ShapeReading.of(graph(roped))).toMatchObject({ loops: 0, homeMinutes: 18, madeMinutes: 4, madeWays: 1 });
  });
  it('is refused where a place cannot be come to, or not come home from', () => {
    expect(() => ShapeReading.of(graph([way('mouth', 'hall', 2), way('den', 'hall', 2, { oneWay: true })])))
      .toThrow('No way from mouth to den');
    expect(() => ShapeReading.of(graph([way('mouth', 'den', 2, { oneWay: true })]))).toThrow('No way home');
  });
});
describe('the first hex and its deep, on ten seeds', () => {
  it('have no more dead ends, nor more ground walked twice, nor fewer ways round than kept', () => {
    const all = PlaceShapes.seeds.map(seed => PlaceShapes.of(seed)), kept = Ratchets.group('place-shapes');
    expect(new Set(all.map(s => s.art)).size).toBe(4);
    const now = Object.entries(PlaceShapes.kept(all)).map(([key, { direction, value }]) => {
      const held = kept[key.replace('place-shapes.', '')]!;
      return [key, value, direction === 'min' ? value <= held : value >= held] as const;
    });
    expect(now.length).toBe(7);
    expect(now.filter(([, , holds]) => !holds)).toEqual([]);
  }, 30000);
});
