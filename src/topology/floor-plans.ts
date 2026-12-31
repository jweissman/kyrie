import { FloorPlanner, type AskedLeaving, type AskedPlace, type FixtureKind, type FloorPlan, type Made, type PlanAsked,
  type WayKind } from 'kyr-cartographer';
import type { GraphPlace, GraphWay, PlaceGraph } from './place-graph';
import { PlanLayout, type Cell } from './plan-layout';
import { RoomUses, type RoomUse } from './room-uses';

// What is known of how a floor looks: what it is made in, how old it is and how wet; and of a room, what it is for,
// where its role does not say, and what the world has standing in it. All of it may be left out.
export interface FloorHints {
  made?: Made; age?: AskedPlace['age']; wet?: AskedPlace['wet'];
  rooms?: ReadonlyMap<string, Pick<AskedPlace, 'use' | 'shape' | 'age' | 'wet' | 'has'>>;
  // Which of its places and ways have been added since the floor was first there, and how late each: 2 and more, for a
  // hidden one is 1 of itself.
  later?: ReadonlyMap<string, number>;
}
// seed: the floor's own name in its world. floor: its places, of all the graph has. cells: where they stand, as the
// plan of the whole sets them (PlanPlaces) or as they were laid when they were drawn (PlaceTemplates); worked out from
// the ways alone where they are not given. spans: how many across and down a room takes that takes more than one.
export interface FloorAsked extends FloorHints {
  seed: string; floor: readonly string[]; cells?: ReadonlyMap<string, Cell>; spans?: ReadonlyMap<string, Cell>;
}

// A floor of a dungeon laid out flat (DR-632, OR-13870): the one place that knows both the world's places and ways and
// the cartographer, which knows nothing of the world (packages/kyr-cartographer). What it gives back is a drawing, and
// the same for every client: no rule, no way's length and no fact of the world is read from it.
export class FloorPlans {
  static of(graph: PlaceGraph, asked: FloorAsked): FloorPlan {
    return FloorPlanner.plan(this.asked(graph, asked), RoomUses.book);
  }
  static asked(graph: PlaceGraph, asked: FloorAsked): PlanAsked {
    const { seed, floor, cells, spans, rooms, later, made = 'cut', age = 1, wet = 0 } = asked;
    const on = new Set(floor), places = this.first(graph, on), all = graph.ways.filter(w => w.a !== w.b);
    const ways = all.filter(w => on.has(w.a) && on.has(w.b)), first = this.open(places.map(p => p.id), ways);
    const at = cells ?? PlanLayout.of(places.map(p => p.id), ways.map(({ a, b }) => ({ a, b })));
    const late = new Map(places.map(p => [p.id, Math.max(first.has(p.id) ? 0 : 1, later?.get(p.id) ?? 0)]));
    const since = new Map(all.map(w => [w.id, this.since(Math.max(late.get(w.a) ?? 0, late.get(w.b) ?? 0,
      w.opens === 'found' ? 1 : 0, later?.get(w.id) ?? 0))]));
    return { seed, made, age, wet,
      places: places.map(p => ({ id: p.id, at: at.get(p.id)!, use: this.use(p.role), ...this.kept(p),
        ...p.size ? { size: p.size } : {}, ...spans?.has(p.id) ? { span: spans.get(p.id)! } : {},
        ...rooms?.get(p.id), ...this.since(late.get(p.id)!) })),
      ways: ways.map(w => ({ id: w.id, a: w.a, b: w.b, kind: this.kinds[w.kind] ?? 'passage', ...this.shut(w),
        ...since.get(w.id) })),
      leaving: all.filter(w => on.has(w.a) !== on.has(w.b)).map(w =>
        ({ ...this.leaving(graph, w, on), ...since.get(w.id) })) };
  }
  private static since(later: number): { later?: number } { return later ? { later } : {}; }
  // The floor's places, the one it is come in by before the others: the graph's entry, or the first a way comes to from
  // off it.
  private static first(graph: PlaceGraph, on: ReadonlySet<string>): GraphPlace[] {
    const from = graph.ways.find(w => on.has(w.a) !== on.has(w.b)), way = from && (on.has(from.a) ? from.a : from.b);
    const entry = on.has(graph.entry) ? graph.entry : way, places = graph.places.filter(p => on.has(p.id));
    return [...places.filter(p => p.id === entry), ...places.filter(p => p.id !== entry)];
  }
  // Those come to without finding anything: every part of the floor its open ways join, but those only a hidden way
  // leads to.
  private static open(ids: readonly string[], ways: readonly GraphWay[]): Set<string> {
    const parts = PlanLayout.parts([...ids].sort(), ways.filter(w => w.opens !== 'found'));
    const hidden = new Set(ways.filter(w => w.opens === 'found').flatMap(w => [w.a, w.b]));
    return new Set(parts.filter(p => p.includes(ids[0]!) || !p.some(id => hidden.has(id))).flat());
  }
  private static readonly kinds: Partial<Record<string, WayKind>> = { door: 'door', gate: 'gate', doorway: 'arch',
    arch: 'arch', crawl: 'crawl', stair: 'steps', steps: 'steps', ladder: 'steps', shaft: 'steps', climb: 'steps' };
  private static readonly closed = { found: 'hidden', unlocked: 'locked', made: 'barred' } as const;
  private static shut({ opens }: GraphWay): Pick<PlanAsked['ways'][number], 'shut'> {
    return opens ? { shut: this.closed[opens] } : {};
  }
  // A way off it: up, down, or out along the same level, by how deep its two ends lie.
  private static leaving(graph: PlaceGraph, way: GraphWay, on: ReadonlySet<string>): AskedLeaving {
    const [from, to] = on.has(way.a) ? [way.a, way.b] : [way.b, way.a];
    const [here, there] = [from, to].map(id => graph.places.find(p => p.id === id)?.depth ?? 0) as [number, number];
    const by = ['ladder', 'shaft', 'climb'].includes(way.kind) ? 'ladder' as const : 'stair' as const;
    return here === there ? { id: way.id, from, goes: 'out', by: 'passage' }
      : { id: way.id, from, goes: there > here ? 'down' : 'up', by };
  }
  // What a room is for, by its role's name where that is one the cartographer knows, or is as good as one.
  private static readonly uses: Partial<Record<string, RoomUse>> = { stair: 'stair', hall: 'hall', gallery: 'gallery',
    chapel: 'chapel', shrine: 'chapel', tomb: 'tomb', crypt: 'tomb', cell: 'cell', recess: 'cell', store: 'store',
    cache: 'cache', treasury: 'cache', leader: 'leader', guard: 'guard', camp: 'camp', forge: 'work', work: 'work',
    library: 'books', archive: 'books', pool: 'pool', cistern: 'pool', den: 'den', court: 'hall', cloister: 'gallery' };
  static use(role?: string): RoomUse { return this.uses[role ?? ''] ?? 'plain'; }
  // A chest is drawn where there is a cache, and nowhere else.
  private static kept({ id, role }: GraphPlace): { has?: { id: string; kind: FixtureKind }[] } {
    return role === 'cache' ? { has: [{ id, kind: 'chest' }] } : {};
  }
}
