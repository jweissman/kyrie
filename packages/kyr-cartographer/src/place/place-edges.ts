import type { PlaceGround } from './place-ground';
import { PlaceRoads } from './place-roads';
import type { PlaceSites } from './place-sites';
import type { Place, PlaceBook, PlaceCell, PlaceEdge, PlaceThrough } from './place-types';

interface EdgesOf { sites: PlaceSites; roads: PlaceRoads; cells: readonly PlaceCell[]; book: PlaceBook }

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
    const { ground, of: { cells, sites: { inside, gates }, roads, book } } = this, m = ground.next(n, side),
      a = cells[n]!, b = cells[m];
    const walled = book.wall.gates > 0 && m >= 0 && inside.has(n) !== inside.has(m), road = m < 0 ? undefined
      : roads.on.get(PlaceRoads.pair(n, m));
    const wet = !!a.water && (!b || !!b.water), gate = walled && road !== undefined && !wet ? gates.findIndex(([g,
      o]) => (g === n && o === m) || (g === m && o === n)) : -1;
    const through = wet ? [this.stream(a, b)] : !b ? road === undefined && !this.ends(n) ? [] : [this.street(a, side,
      6, 'road')]
      : walled ? gate < 0 ? [] : [this.street(a.ground > b.ground ? a : b, side, road!, 'road')] : this.passes(a, b,
        side, road);
    this.edges.push({ id: `edge ${n} ${side}`, between: b ? [a.id, b.id] : [a.id], side, through,
      ...walled && { wall: { of: 'wall', ...gate >= 0 && { gate: `gate ${gate + 1}` } } } });
  }
  // Whether a road comes to the land's end there.
  private ends(n: number): boolean { return this.of.roads.roads.some(r => r.id.startsWith('road from')
    && r.cells.at(-1) === this.ground.id(n)); }
  private stream({ water }: PlaceCell, other: PlaceCell | undefined): PlaceThrough {
    const wide = Math.min(...[water, other?.water].map(w => w ? this.wide(w.course) : 64));
    return { level: 0, kind: 'water', at: 33, wide };
  }
  private wide(course: string): number { return course === 'lake' ? 64 : course === 'canal' ? 10 : course === 'river'
    ? this.of.book.water.wide
    : this.of.book.water.wide * (course === 'arm' ? 0.6 : 0.4); }
  private street(low: PlaceCell, side: 0 | 1, wide: number, kind: PlaceThrough['kind']): PlaceThrough {
    return { level: low.water ? 1 : low.ground, kind, at: side ? PlaceEdges.across[0] : PlaceEdges.down[0], wide };
  }
  // Every level that both of them have; at the land's own, the street and its lanes.
  private passes(a: PlaceCell, b: PlaceCell, side: 0 | 1, road: number | undefined): PlaceThrough[] {
    const { book: { uses } } = this.of;
    if (a.water ?? b.water) { return road === undefined ? [] : [this.street(a.water ? b : a, side, road, 'road')]; }
    if (a.great !== undefined && a.great === b.great) { return [this.street(a, side, 8, 'road')]; }
    // A great thing is come to by its road alone.
    if ((a.great ?? b.great) !== undefined) { return road === undefined ? [] : [this.street(a.ground > b.ground ? a
      : b, side, road, 'road')]; }
    const level = Math.max(a.ground, b.ground), low = Math.min(a.ground, b.ground);
    if (level - low > 1) { return []; }
    const kinds = [uses[a.use]!.streets, uses[b.use]!.streets], own = road !== undefined ? 'road' as const
      : kinds.includes('none') ? undefined
      : kinds.includes('lane') ? 'lane' as const : 'street' as const;
    const at = (i: number): number => side ? PlaceEdges.across[i % 2]! : PlaceEdges.down[i]!, out: PlaceThrough[] = [];
    if (own) {
      out.push({ level, kind: own, at: at(level - low), wide: road ?? (own === 'lane' ? 3 : 5) });
      if (side && own !== 'road') { out.push({ level, kind: own, at: at(1), wide: own === 'lane' ? 2 : 5 }); }
    }
    // A walk goes on from ward to ward across the page; down it, it would hide what is under it. Fields have none.
    for (const over of side || kinds.includes('none') ? [] : a.levels.filter(l => l > level && b.levels.includes(l)
      && l - low < 4)) {
      out.push({ level: over, kind: 'walk', at: at(over - low), wide: over - low === 2 ? 6 : 3 });
    }
    return out;
  }
}
