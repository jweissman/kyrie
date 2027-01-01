import { describe, expect, it } from 'bun:test';
import { PlacePlanner, PlaceTrue, type Place, type PlaceBook } from 'kyr-cartographer';

// A whole place as a grid of wards, before any of them is made (DR-715, DR-716).
const book = await Bun.file(new URL('../data/generation/places.json', import.meta.url)).json() as
  Record<'city' | 'estate', PlaceBook>;
const made = (['city', 'estate'] as const).flatMap(kind =>
  Array.from({ length: 6 }, (_, i) => new PlacePlanner(book[kind]).plan(`${kind} ${i}`, kind)));
const cell = (place: Place, id: string): Place['cells'][number] => place.cells.find(c => c.id === id)!;

describe('a place laid out as a grid of wards', () => {
  it('has the two cells of every edge agree on it, and all its streets, bridges and great things come to', () => {
    expect(made.flatMap(place => PlaceTrue.wrong(place).map(what => `${place.key}: ${what}`))).toEqual([]);
  });
  it('is seen to be wrong where a bridge is taken away from its edges', () => {
    const [place] = made, { cell: wet } = place!.bridges[0]!;
    const cut = place!.edges.map(e => e.between.includes(wet) ? { ...e, through: [] } : e);
    expect(PlaceTrue.wrong({ ...place!, edges: cut })).toContain('bridge 1 goes nowhere');
  });
  it('has a closed wall, which a road goes through at each gate and nowhere else', () => {
    for (const place of made) {
      const wall = place.edges.filter(e => e.wall), open = wall.filter(e => e.through.some(t => t.kind !== 'water'));
      expect([place.key, open.map(e => e.wall!.gate).sort()]).toEqual([place.key, place.gates.map(g => g.id).sort()]);
      // Between a cell within and one without there is always a piece of it.
      const sides = place.edges.filter(e => e.between.length === 2
        && cell(place, e.between[0]!).within !== cell(place, e.between[1]!).within);
      expect([place.key, sides.length]).toEqual([place.key, wall.length]);
    }
  });
  it('is the same from the same key, and another from another', () => {
    const [a, b] = made, again = new PlacePlanner(book.city).plan('city 0', 'city');
    expect(again).toEqual(a!);
    const same = a!.cells.filter((c, i) => c.use === b!.cells[i]!.use).length;
    expect(same / a!.cells.length).toBeLessThan(0.5);
  });
});
