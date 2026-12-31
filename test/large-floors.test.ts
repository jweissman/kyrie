import { describe, expect, it } from 'bun:test';
import { PlanChecks } from 'kyr-cartographer';
import house from '../doc/authoring/examples/great-house.json';
import { FloorPlans } from '../src/topology/floor-plans';
import type { PlaceGraph } from '../src/topology/place-graph';
import type { Tables, Templates } from '../src/topology/place-inheriting';
import { PlaceLaying } from '../src/topology/place-laying';
import { PlaceTemplates } from '../src/topology/place-templates';
import type { Cell } from '../src/topology/plan-layout';

// A floor of many rooms laid by its parts (OR-13971, DR-664), of the great house an author reads: every room on cells
// of its own, the ways short, and the whole walkable as the cartographer draws it. One floor of each key; two hundred
// keys, each with all its floors, were gone through when it was made.
const drawn = new PlaceTemplates(house.tables as unknown as Tables, house.templates as unknown as Templates,
  { laid: false });
const floorOf = (n: number): PlaceGraph =>
  PlaceLaying.floors(drawn.strict(`house:${n}`, 'great_house', { depth: 1 }).graph)[n % 4]!;
const taken = (id: string, { cells, spans }: ReturnType<typeof PlaceLaying.laid>): Cell[] => {
  const [x, y] = cells.get(id)!, [w, h] = spans.get(id) ?? [1, 1];
  return Array.from({ length: w * h }, (_, i): Cell => [x + i % w, y + Math.floor(i / w)]);
};

describe('a floor of many rooms', () => {
  it('is laid out by its parts, and can be walked', () => {
    for (let n = 0; n < 16; n++) {
      const floor = floorOf(n), laid = PlaceLaying.laid(floor), ids = floor.places.map(p => p.id);
      expect(ids.length).toBeGreaterThan(30);
      const cells = ids.flatMap(id => taken(id, laid).map(c => c.join()));
      expect(new Set(cells).size).toBe(cells.length);
      const beside = floor.ways.filter(w => !w.oneWay && !w.openedAt).map(w => taken(w.a, laid).some(p =>
        taken(w.b, laid).some(q => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1)));
      expect(beside.filter(b => b).length / beside.length).toBeGreaterThan(0.75);
      const plan = FloorPlans.of(floor, { seed: `house:${n}`, floor: ids, ...laid });
      expect([n, PlanChecks.wrong(plan), plan.rooms.length]).toEqual([n, [], ids.length]);
      const vast = floor.places.filter(p => p.size === 'vast').length;
      expect(vast >= 1 && vast <= 3).toBeTrue();
    }
  }, 30_000);
  it('is laid the same each time, and the other way up where it is asked so', () => {
    const floor = floorOf(1), { cells, spans } = PlaceLaying.laid(floor), down = PlaceLaying.laid(floor, false);
    expect(PlaceLaying.laid(floor)).toEqual({ cells, spans });
    const last = Math.max(...floor.places.flatMap(p => taken(p.id, { cells, spans })).map(c => c[1]));
    for (const [id, [x, y]] of cells) {
      expect(down.cells.get(id)).toEqual([x, last - y - (spans.get(id)?.[1] ?? 1) + 1]);
    }
  });
});
