import { describe, expect, it } from 'bun:test';
import { PlaceLaying } from '../src/topology/place-laying';
import { GreatHouse } from './support/great-house';

// A floor of many rooms laid by its parts (OR-13971, DR-664): every room on cells of its own, the ways short, and the
// whole walkable as the cartographer draws it. One floor for each of sixteen keys; two hundred are the night's
// (test/large-floors-many).
describe('a floor of many rooms', () => {
  it('is laid out by its parts, and can be walked', () => {
    expect(Array.from({ length: 16 }, (_, n) => GreatHouse.wrong(n)).flat()).toEqual([]);
  }, 30_000);
  it('is laid the same each time, and the other way up where it is asked so', () => {
    const floor = GreatHouse.floor(1), { cells, spans } = PlaceLaying.laid(floor);
    const down = PlaceLaying.laid(floor, false);
    expect(PlaceLaying.laid(floor)).toEqual({ cells, spans });
    const last = Math.max(...floor.places.flatMap(p => GreatHouse.taken(p.id, { cells, spans })).map(c => c[1]));
    for (const [id, [x, y]] of cells) {
      expect(down.cells.get(id)).toEqual([x, last - y - (spans.get(id)?.[1] ?? 1) + 1]);
    }
  });
});
