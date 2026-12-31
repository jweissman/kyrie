import { PlanFinds, type Find, PlanKnown, StructurePlan, type FloorPlan, type InkAlike } from 'kyr-cartographer';
import { EntityIndex, type Entity, type Module } from 'kyr-lang';
import { Counted } from '../counted';
import { HexBoundary } from '../hex-boundary';
import { InstalledBy } from '../installed-by';
import { Depth } from '../topology/depth';
import { FloorPlans } from '../topology/floor-plans';
import { FloorTold } from '../topology/floor-told';
import { ModuleGraph } from '../topology/module-graph';
import type { GraphWay, PlaceGraph } from '../topology/place-graph';
import { PlanLayout } from '../topology/plan-layout';
import { PlanPlaces } from '../topology/plan-places';
import { Structures, type Raised } from '../topology/structures';
import type { Chart } from './screen-types';

// A floor under the ground as the company knows it, laid out flat (DR-632, OR-13872): the plan with nothing on it but
// that; what each place on it, and each way off it, is called; which place each way off it goes to; and where they are.
// alike: which of its rooms are of a kind, of a building that says so. key: the same for the same drawing.
export interface FloorSheet { key: string; plan: FloorPlan; names: Record<string, string>; off: Record<string, string>;
  here: string; alike?: Record<string, InkAlike> }
type Edge = Chart['edges'][number];
// The rooms of a floor that ways join to one another, and every way of theirs; under: whose floor it is;
// raised: the building it is a floor of, and which floor, where that is kept as a record.
interface Whole { name: string; rooms: string[]; ways: GraphWay[]; under?: Entity;
  raised?: { of: Raised; floor: number } }

// The whole floor is laid out once for a world as it stands, whatever is known of it, and each sheet is that with what
// is not known left out: so nothing on it moves as more is found. What is known is the chart's to say (RoomsPlan), the
// same rows every client draws: a room come to, a way known of, a way off the floor.
export class FloorSheets {
  // How late a way made in play is: after every other.
  private static readonly made = 99;
  // floor: the level or the area a place is of (ChartModel.floor).
  static of(module: Module, chart: Chart | undefined,
    floor: (id: string) => Entity | undefined, finds: readonly Find[] = []): FloorSheet | undefined {
    const here = chart?.places.find(p => p.here)?.id;
    if (!chart || here === undefined) { return undefined; }
    const whole = this.raised(module, here) ?? this.whole(module, here, floor);
    if (!whole) { return undefined; }
    const known = this.known(whole, chart), laid = new Set(whole.ways.map(w => w.id));
    const added = whole.raised ? [] : known.edges.filter(e => !laid.has(e.id));
    const plan = PlanFinds.of(this.laid(module, whole, added), here, finds);
    const shut = new Set(known.edges.filter(e => e.status === 'blocked').map(e => e.id));
    const ids = known.edges.map(e => e.id), all = new Set(ids);
    const seen = { rooms: known.rooms, ways: all, leaving: all }, on = PlanKnown.of(plan, seen);
    const stopped = this.stopped(on, shut, whole.raised?.of);
    const objects = finds.map(f => `${here}/${f.id}/${f.draw}`);
    const keys = [whole.name, ...[...known.rooms].sort(), ...ids.map(id => shut.has(id) ? `${id}!` : id).sort(), ...objects];
    return { key: keys.join(' '), here,
      names: known.names, off: known.off, ...whole.raised && this.alike(whole.raised.of),
        plan: this.shut(stopped.size ? PlanKnown.of(plan, { ...seen, stopped }) : on, shut, !!whole.raised) };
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
  private static alike({ record, rooms }: Raised): Pick<FloorSheet, 'alike'> {
    const alike = record.rooms.flatMap(({ id, alike: one }) => one
      ? [[rooms.get(id)!, { one, many: Counted.plural(one) }] as const] : []);
    return alike.length ? { alike: Object.fromEntries(alike) } : {};
  }
  // The ways that nobody can go along now and that have no door on the plan to be drawn shut: a bridge down, a passage
  // full of water, a locked door on the far side of what is known; and, of a building, any way that has fallen,
  // whatever stood in it.
  private static stopped(plan: FloorPlan, shut: ReadonlySet<string>, raised: Raised | undefined): Set<string> {
    const doors = new Set(plan.doors.map(d => d.way));
    const fell = new Set(raised?.record.ways.filter(w => w.state === 'fallen').map(w => raised.ways.get(w.id)!));
    return new Set([...shut].filter(id => fell.has(id) || !doors.has(id)));
  }
  // A door, or a stair, that bars the way now is drawn barred, however it was made; and, of a building kept as a
  // record, one that no longer does is drawn open. One that was hidden and has been found is gone through, unless
  // something bars it too.
  private static shut(plan: FloorPlan, shut: ReadonlySet<string>, raised: boolean): FloorPlan {
    if (!shut.size && !raised) { return plan; }
    return { ...plan, doors: plan.doors.map(({ shut: was, ...d }) =>
      shut.has(d.way) ? { ...d, shut: was === 'locked' ? was : 'barred' } : raised || !was ? d : { ...d, shut: was }),
      leaving: plan.leaving.map(({ shut: was, ...l }) =>
        shut.has(l.id) ? { ...l, shut: was === 'locked' ? was : 'barred' } : l) };
  }
  private static laid(module: Module, whole: Whole, added: readonly Edge[]): FloorPlan {
    if (whole.raised) { return this.standing(module, whole.name, whole.raised); }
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
  // The floor of a building kept as a record is that record's, and is laid out nowhere else (DR-665). Its doors are
  // drawn shut while the world has them so, and as the record says each is shut.
  private static standing(module: Module, name: string, { of, floor }: NonNullable<Whole['raised']>): FloorPlan {
    return HexBoundary.laid(module, `structure ${name}`, () => 
      StructurePlan.of(of.record, { floor, rooms: of.rooms, ways: of.ways, whole: true }));
  }
  private static raised(module: Module, here: string): Whole | undefined {
    const of = Structures.at(module, here);
    if (!of) { return undefined; }
    const by = new Map(of.record.rooms.map(r => [of.rooms.get(r.id)!, r.floor ?? 0] as const)), floor = by.get(here)!;
    const rooms = [...by].filter(([, n]) => n === floor).map(([id]) => id), on = new Set(rooms);
    return { name: `${of.ways.values().next().value} ${floor}`, rooms, raised: { of, floor },
      ways: ModuleGraph.of(module, '').ways.filter(w => on.has(w.a) || on.has(w.b)) };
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
