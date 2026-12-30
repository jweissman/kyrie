import { PlanKnown, type FloorPlan } from 'kyr-cartographer';
import { EntityIndex, type Entity, type Module } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { InstalledBy } from '../installed-by';
import { Depth } from '../topology/depth';
import { FloorPlans } from '../topology/floor-plans';
import { FloorTold } from '../topology/floor-told';
import { ModuleGraph } from '../topology/module-graph';
import type { GraphWay, PlaceGraph } from '../topology/place-graph';
import { PlanLayout } from '../topology/plan-layout';
import { PlanPlaces } from '../topology/plan-places';
import type { Chart } from './screen-types';

// A floor under the ground as the company knows it, laid out flat (DR-632, OR-13872): the plan with nothing on it but
// that; what each place on it, and each way off it, is called; which place each way off it goes to; and where they are.
// key: the same for the same drawing.
export interface FloorSheet { key: string; plan: FloorPlan; names: Record<string, string>; off: Record<string, string>;
  here: string }
type Edge = Chart['edges'][number];
// The rooms of a floor that ways join to one another, and every way of theirs; under: whose floor it is.
interface Whole { name: string; rooms: string[]; ways: GraphWay[]; under?: Entity }

// The whole floor is laid out once for a world as it stands, whatever is known of it, and each sheet is that with what
// is not known left out: so nothing on it moves as more is found. What is known is the chart's to say (RoomsPlan), the
// same rows every client draws: a room come to, a way known of, a way off the floor.
export class FloorSheets {
  // How late a way made in play is: after every other.
  private static readonly made = 99;
  // floor: the level or the area a place is of (ChartModel.floor).
  static of(module: Module, chart: Chart | undefined,
    floor: (id: string) => Entity | undefined): FloorSheet | undefined {
    const here = chart?.places.find(p => p.here)?.id;
    if (!chart || here === undefined) { return undefined; }
    const whole = this.whole(module, here, floor);
    if (!whole) { return undefined; }
    const known = this.known(whole, chart), added = known.edges.filter(e => !whole.ways.some(w => w.id === e.id));
    const plan = this.laid(module, whole, added), shut = new Set(known.edges.filter(e => e.status === 'blocked').map(e => e.id));
    const ids = known.edges.map(e => e.id), all = new Set(ids);
    return { key: [whole.name, ...[...known.rooms].sort(), ...ids.map(id => shut.has(id) ? `${id}!` : id).sort()].join(' '), here,
      names: known.names, off: known.off,
        plan: this.shut(PlanKnown.of(plan, { rooms: known.rooms, ways: all, leaving: all }), shut) };
  }
  // The chart's rooms and ways that are of this floor; a way off it by the name of the place it goes to.
  private static known(whole: Whole, chart: Chart): { rooms: Set<string>; edges: Edge[] } & Pick<FloorSheet, 'names' | 'off'> {
    const on = new Set(whole.rooms), edges = chart.edges.filter(e => on.has(e.from) || on.has(e.to));
    const rooms = new Set(chart.places.filter(p => on.has(p.id) && (p.visited || p.here)).map(p => p.id));
    const called = new Map(chart.places.map(p => [p.id, p.name] as const)), names: FloorSheet['names'] = {}, off: FloorSheet['off'] = {};
    for (const [id, name] of called) { if (on.has(id)) { names[id] = name; } }
    for (const e of edges) {
      const to = on.has(e.from) ? e.to : e.from;
      if (!on.has(to)) { names[e.id] = called.get(to) ?? e.name; off[e.id] = to.replace(/^beyond:/, ''); }
    }
    return { rooms, edges, names, off };
  }
  // A door that bars the way now is drawn barred, however it was made.
  private static shut(plan: FloorPlan, shut: ReadonlySet<string>): FloorPlan {
    return shut.size ? { ...plan, doors: plan.doors.map(d => shut.has(d.way) && !d.shut ? { ...d, shut: 'barred' } : d) } : plan;
  }
  private static laid(module: Module, whole: Whole, added: readonly Edge[]): FloorPlan {
    const { name, rooms, under } = whole, on = new Set(rooms);
    return HexBoundary.laid(module, `floor ${name} ${added.map(e => e.id).sort().join(' ')}`, () => {
      const made = added.map((e): GraphWay => ({ id: e.id, a: e.from, b: e.to, kind: 'passage', minutes: 1 }));
      const ways = [...whole.ways, ...made.filter(w => on.has(w.a) && on.has(w.b))],
        { byId } = EntityIndex.of(module.entities);
      const ids = [...new Set([...rooms, ...ways.flatMap(w => [w.a, w.b])])];
      const graph: PlaceGraph = { entry: '', ways, places: ids.map(id => ({ id, depth: Depth.of(byId, module, id) ?? 0 })) };
      const cells = PlanPlaces.of(module, `floor ${name}`, () => new Map(rooms.map(r => [r, r])));
      return FloorPlans.of(graph, { seed: name, floor: rooms, cells, later: this.later(module, rooms, made),
        ...FloorTold.of(module, { rooms: on, ways, built: under?.space?.kind === 'building',
          ...under ? { level: under.id } : {} }) });
    });
  }
  // What another installation set in the floor is laid after its own, one after another in the world's order; and a way
  // made in play after all of them.
  private static later(module: Module, rooms: readonly string[], made: readonly GraphWay[]): Map<string, number> {
    const by = rooms.map(r => InstalledBy.entity(module, r)), order = [...new Set(by)];
    return new Map([...rooms.map((r, i) => [r, order.indexOf(by[i])] as const).filter(([, n]) => n).map(([r, n]) =>
      [r, n + 1] as const),
      ...made.map(w => [w.id, this.made] as const)]);
  }
  // The rooms of the place's floor that ways join it to, hidden ones too; of an area above the ground, those under it.
  private static whole(module: Module, here: string, floor: (id: string) => Entity | undefined): Whole | undefined {
    const { byId } = EntityIndex.of(module.entities), under = floor(here), room = byId.get(here);
    if (room?.space?.shelter !== 'underground') { return undefined; }
    const below = under?.space?.kind !== 'level', name = `${under?.id ?? ''}${below ? ' below' : ''}`;
    const parts = HexBoundary.laid(module, `floors ${name}`, () => {
      const rooms = module.entities.filter(e => e.space?.kind === 'room' && floor(e.id) === under
        && (!below || e.space.shelter === 'underground')).map(e => e.id);
      const on = new Set(rooms), ways = ModuleGraph.of(module, '').ways.filter(w => on.has(w.a) || on.has(w.b));
      return PlanLayout.parts(rooms, ways.filter(w => on.has(w.a) && on.has(w.b))).map((part): Whole => {
        // Named by the first of them in the world's order: what is set in it later comes after.
        const own = new Set(part), held = rooms.filter(r => own.has(r));
        return { name: `${name} ${held[0]}`, rooms: held, ways: ways.filter(w => own.has(w.a) || own.has(w.b)),
          ...under ? { under } : {} };
      });
    });
    return parts.find(p => p.rooms.includes(here));
  }
}
