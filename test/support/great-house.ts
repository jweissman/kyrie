import { PlanChecks } from 'kyr-cartographer';
import house from '../../doc/authoring/examples/great-house.json';
import { FloorPlans } from '../../src/topology/floor-plans';
import type { PlaceGraph } from '../../src/topology/place-graph';
import type { Tables, Templates } from '../../src/topology/place-inheriting';
import { PlaceLaying } from '../../src/topology/place-laying';
import { PlaceTemplates } from '../../src/topology/place-templates';
import type { Cell } from '../../src/topology/plan-layout';

// The great house an author reads (doc/authoring/examples), a floor of it for each key, and all that is wrong with the
// floor as it is laid by its parts and drawn (OR-13971, DR-664): said in words, so that a key that fails says why.
export class GreatHouse {
  private static readonly drawn = new PlaceTemplates(house.tables as unknown as Tables,
    house.templates as unknown as Templates, { laid: false });
  static floor(n: number): PlaceGraph {
    return PlaceLaying.floors(this.drawn.strict(`house:${n}`, 'great_house', { depth: 1 }).graph)[n % 4]!;
  }
  static taken(id: string, { cells, spans }: ReturnType<typeof PlaceLaying.laid>): Cell[] {
    const [x, y] = cells.get(id)!, [w, h] = spans.get(id) ?? [1, 1];
    return Array.from({ length: w * h }, (_, i): Cell => [x + i % w, y + Math.floor(i / w)]);
  }
  static wrong(n: number): string[] {
    const floor = this.floor(n), laid = PlaceLaying.laid(floor), ids = floor.places.map(p => p.id), out: string[] = [];
    const say = (holds: boolean, otherwise: string) => { if (!holds) { out.push(`${n}: ${otherwise}`); } };
    say(ids.length > 30, `${ids.length} rooms`);
    const cells = ids.flatMap(id => this.taken(id, laid).map(c => c.join()));
    say(new Set(cells).size === cells.length, 'two rooms on one cell');
    const beside = floor.ways.filter(w => !w.oneWay && !w.openedAt).map(w => this.taken(w.a, laid).some(p =>
      this.taken(w.b, laid).some(q => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1)));
    const short = beside.filter(b => b).length / beside.length;
    say(short > 0.75, `${Math.round(short * 100)} in a hundred of its ways are short`);
    const plan = FloorPlans.of(floor, { seed: `house:${n}`, floor: ids, ...laid });
    say(plan.rooms.length === ids.length, `${plan.rooms.length} rooms drawn of ${ids.length}`);
    const vast = floor.places.filter(p => p.size === 'vast').length;
    say(vast >= 1 && vast <= 3, `${vast} vast rooms`);
    return [...out, ...PlanChecks.wrong(plan).map(w => `${n}: ${w}`)];
  }
}
