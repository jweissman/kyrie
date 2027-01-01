import { PlaceGround } from './place-ground';
import { PlaceRoads } from './place-roads';
import type { PlaceSites } from './place-sites';
import { PlaceWaters, type Courses } from './place-water';
import type { Place, PlaceBook, PlaceCell, PlaceEdge, PlaceThrough } from './place-types';

interface EdgesOf { sites: PlaceSites; roads: PlaceRoads; cells: readonly PlaceCell[]; book: PlaceBook;
  water: Courses }

// What goes over the edge between each two cells, agreed here once for both of them; and the wall, which goes along
// edges and has its gates in them.
export class PlaceEdges {
  // How far along an edge each thing's middle is: on one that goes down the page, the street low and each walk over it
  // further up, so that the lower is not hidden by the higher; on one that goes across it, two streets with the water
  // between them.
  private static readonly down = [43, 29.5, 15, 4.5] as const;
  private static readonly across = [12.5, 52.5] as const;
  private readonly edges: PlaceEdge[] = [];
  private constructor(private readonly ground: PlaceGround, private readonly of: EdgesOf) {}
  static of(ground: PlaceGround, of: EdgesOf): Pick<Place, 'edges' | 'walls' | 'gates'> {
    const all = new PlaceEdges(ground, of), { sites, book: { wall } } = of;
    for (const { at } of of.cells) { for (const side of [0, 1] as const) { all.edge(ground.n(at), side); } }
    const own = all.edges.filter(e => e.wall);
    const gates = sites.gates.flatMap(([n], i) => {
      const edge = own.find(e => e.wall!.gate === `gate ${i + 1}`);
      return edge ? [{ id: `gate ${i + 1}`, edge: edge.id, within: ground.id(n), by: { pattern: 'gate',
        from: ['wall'] } }] : [];
    });
    return { edges: all.edges, gates, walls: wall.gates ? [{ id: 'wall', kind: wall.kind, high: wall.high,
      edges: own.map(e => e.id),
      by: { pattern: wall.kind, from: [] } }] : [] };
  }
  private edge(n: number, side: 0 | 1): void {
    const { ground, of: { cells, water, sites: { inside }, roads, book } } = this, m = ground.next(n, side);
    const a = cells[n]!, b = cells[m], road = m < 0 ? undefined : roads.on.get(PlaceRoads.pair(n, m));
    const walled = book.wall.gates > 0 && m >= 0 && inside.has(n) !== inside.has(m);
    const gate = walled && road !== undefined ? this.gate(n, m) : -1, over = walled ? gate < 0 ? []
      : [this.street(a.ground > b!.ground ? a : b!, side, road!, 'road')] : b ? this.passes(a, b, side, road)
      : this.ends(n) ? [this.street(a, side, 6, 'road')] : [];
    const through = [...PlaceWaters.flows(ground, water, n, side) ? [this.stream(a, b, side)] : [], ...over];
    this.edges.push({ id: `edge ${n} ${side}`, between: b ? [a.id, b.id] : [a.id], side, through,
      ...walled && { wall: { of: 'wall', ...gate >= 0 && { gate: `gate ${gate + 1}` } } } });
  }
  private gate(n: number, m: number): number {
    return this.of.sites.gates.findIndex(([g, o]) => (g === n && o === m) || (g === m && o === n));
  }
  // Whether a road comes to the land's end there.
  private ends(n: number): boolean { return this.of.roads.roads.some(r => r.id.startsWith('way out of')
    && r.cells.at(-1) === this.ground.id(n)); }
  // Narrow water is told with the quays on both its hands; where it goes across the page, it is under the raised walk.
  private stream({ water: a }: PlaceCell, other: PlaceCell | undefined, side: 0 | 1): PlaceThrough {
    const { of: { water: { all } } } = this, both = [a, other?.water].filter(w => w !== undefined);
    const wide = PlaceGround.least(both.map(w => all.find(({ id }) => id === w.course)!.wide));
    return both.some(w => w.narrow) && !side ? { level: 0, kind: 'water', at: 35.5, wide: 9 }
      : { level: 0, kind: 'water', at: 33, wide };
  }
  private static at(side: 0 | 1, i: number): number { return side ? this.across[i % 2]! : this.down[i]!; }
  private static deep({ water }: PlaceCell): boolean { return !!water && !water.narrow; }
  private street(low: PlaceCell, side: 0 | 1, wide: number, kind: PlaceThrough['kind']): PlaceThrough {
    return { level: PlaceEdges.deep(low) ? 1 : low.ground, kind, at: side ? PlaceEdges.across[0] : PlaceEdges.down[0],
      wide };
  }
  // Every level that both of them have; at the land's own, the street and its lanes.
  private passes(a: PlaceCell, b: PlaceCell, side: 0 | 1, road: number | undefined): PlaceThrough[] {
    const { book: { uses } } = this.of;
    const deep = PlaceEdges.deep(a);
    if (deep || PlaceEdges.deep(b)) { return road === undefined ? [] : [this.street(deep ? b : a, side, road,
      'road')]; }
    if (a.great !== undefined && a.great === b.great) { return [this.street(a, side, 8, 'road')]; }
    // A great thing is come to by its road alone, through the middle of its front.
    if ((a.great ?? b.great) !== undefined) {
      return road === undefined ? [] : [{ ...this.street(a.ground > b.ground ? a : b, side, road, 'road'), at: side
        ? 32 : 43 }];
    }
    const level = Math.max(a.ground, b.ground), low = Math.min(a.ground, b.ground);
    if (level - low > 1) { return []; }
    const kinds = [uses[a.use]!.streets, uses[b.use]!.streets], own = road !== undefined ? 'road' as const
      : kinds.includes('none') ? undefined
      : kinds.includes('lane') ? 'lane' as const : 'street' as const;
    const out: PlaceThrough[] = [];
    if (own) {
      out.push({ level, kind: own, at: PlaceEdges.at(side, level - low), wide: road ?? (own === 'lane' ? 3 : 5) });
      if (side && own !== 'road') { out.push({ level, kind: own, at: PlaceEdges.at(side, 1), wide: own === 'lane' ? 2
        : 5 }); }
    }
    // A walk goes on from ward to ward across the page; down it, it would hide what is under it. Fields have none.
    for (const over of side || kinds.includes('none') ? [] : a.levels.filter(l => l > level && b.levels.includes(l)
      && l - low < 4)) {
      out.push({ level: over, kind: 'walk', at: PlaceEdges.at(side, over - low), wide: over - low === 2 ? 6 : 3 });
    }
    return out;
  }
}
