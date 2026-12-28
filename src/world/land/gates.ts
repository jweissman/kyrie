import { Borders, type Side } from './borders';
import { Roads, type Road } from './roads';
import { Terrain, type Land } from './terrain';
import type { Cover } from './land-cover';
import type { Seat } from './settling';
import { Firth } from './firth';

// Where a province's way in stands: a province is an adventure installed as part of the country (Mission 18's Gate B),
// not a country beyond a march; its way in is a place a little in from the side its folk have always said it lies
// on, on land of the kind it is (fells for a dale under a ridge, fen for a delta), with a road to it from the nearest
// town that can reach it. Found as a march's road is (Borders), but inland, and clear of the towns, the marches and
// the other provinces' ways in. A harbour's stands beside the sea; where the country has no coast on its side, at the
// head of a firth cut in from that side over open land (firth: its cells, let in as sea once the ways in are found).
export interface Gate { id: string; side: Side; seat: number; cell: number; road: Road; firth?: number[] }
// shore: a harbour's way in, which stands beside the sea (Tolleth, M19-101). apart: a province placed after the first
// country filled (OR-5910), whose way in stands this many hexes or more from the first town, off every road, and may
// lie anywhere in from its side, on the country's interior land, where the edge has no room left.
export interface Wanted { id: string; side: Side; covers: Cover[]; shore?: boolean; apart?: number }
// keep: the cells no firth may be cut over (whatever stands or runs there: towns, sites, roads, rivers, marches).
// clear: how many hexes from any of those taken, and from a town, a way in stands (two, where nothing says).
interface Around { seats: Seat[]; built: Set<number>; taken: number[]; keep?: number[]; clear?: number }
export class Gates {
  // How far in from its side a way in may lie: never on the edge itself, where the march-stone is.
  static readonly depths = [2, 3, 4, 5, 6];
  // around: the country's settlements, the cells its roads cross, and the cells already taken (marches, sites).
  // One the country has no room for so is looked for again once all the rest have theirs, beside another's way in: a
  // country that holds sixty-eight had left one to three of them out of a world, with no way there (OR-13237).
  static make(land: Land, around: Around, wanted: Wanted[]): Gate[] {
    const gates: Gate[] = [];
    for (const clear of [2, 1]) {
      for (const w of wanted.filter(x => !gates.some(g => g.id === x.id))) {
        const gate = this.one(land, { ...around, clear, taken: [...around.taken, ...gates.map(g => g.cell)],
          keep: [...around.keep ?? [], ...gates.flatMap(g => [g.cell, ...g.road.cells, ...g.firth ?? []])] }, w);
        if (gate) { gates.push(gate); }
      }
    }
    return wanted.flatMap(w => gates.find(g => g.id === w.id) ?? []);
  }
  private static one(land: Land, at: Around, w: Wanted): Gate | undefined {
    const order = at.seats.map((s, i) => ({ i, d: Borders.depth(land, w.side, s.cell) })).sort((a, b) => a.d - b.d);
    const any: Cover[] = ['meadow', 'heath', 'wood', 'fell', 'fen', 'peak'], keep = new Set(at.keep ?? []);
    // One wanted beside the sea is looked for there first, on its own kinds of land and then on any; then anywhere.
    const tries: [Cover[], boolean][] = [...w.shore ? [[w.covers, true], [any, true]] as [Cover[], boolean][] : [],
      [w.covers, false], [any, false]];
    for (const [covers, shore] of tries) {
      const clear = [...at.seats.map(s => s.cell), ...at.taken];
      const apart = w.apart && at.seats[0] ? { from: at.seats[0].cell, hexes: w.apart, built: at.built } : undefined;
      const kinds = { covers, shore, keep, ...at.clear ? { hexes: at.clear } : {}, ...apart ? { apart } : {} };
      for (const cell of this.cells(land, w.side, kinds, clear)) {
        const firth = shore ? this.firth(land, cell, w.side, keep) : undefined;
        const to = { w, cell, firth, order }, gate = this.road(land, at, to, false) ?? this.road(land, at, to, true);
        if (gate) { return gate; }
      }
    }
    return undefined;
  }
  // The road to a way in from the nearest town that can reach it, by the shortest way; from the first town (the seats'
  // first, where a company begins) only where no other town's road can reach it (first). The first town is simple
  // (the owner's ruling): its landing had been the provinces' crossroads, 45 ways on and 27 of them into provinces at
  // Porthalen (WD-12), 16 of 33 provinces' roads leaving thorn's Misthythe. The way in stands where it stood.
  private static road(land: Land, at: Around, { w, cell, firth, order }: { w: Wanted; cell: number;
    firth?: number[]; order: { i: number }[] }, first: boolean): Gate | undefined {
    for (const { i } of order) {
      const from = at.seats[i]!.cell, route = Roads.route(land, from, cell, at.built).cells;
      // Its road does not run where the firth will be.
      if (!route.length || firth?.some(c => route.includes(c))) { continue; }
      const begun = Roads.begun(at.seats, i, route);
      if (!first && at.seats.length > 1 && begun.seat === 0) { continue; }
      return { id: w.id, side: w.side, seat: i, cell, road: Roads.road(land, begun.cells[0]!, cell, begun.cells),
        ...firth?.length ? { firth } : {} };
    }
    return undefined;
  }
  // The cells a firth to a harbour's way in must let the sea over: none beside the sea already.
  private static firth(land: Land, cell: number, side: Side, keep: Set<number>): number[] | undefined {
    if (this.shore(land, cell)) { return undefined; }
    return Firth.clear(land, cell, side, keep)?.filter(c => land.cover[c] !== 'sea');
  }
  // Cells of the kinds wanted, a few in from the side, clear of what is there: the shallowest first, then the kind
  // most wanted, then nearest the middle of the side. One wanted beside the sea may be on any cell but the edge that
  // is beside it, or that a firth can be cut to cleanly from the side (the shallowest, the shortest firth).
  // One placed apart (see Wanted) stands its hexes or more from the first town, on no road, at any depth in.
  // Clear by two hexes, or by as many as are said (hexes: see make).
  private static cells(land: Land, side: Side, { covers, shore, keep, hexes = 2, apart }: { covers: Cover[];
    shore: boolean; keep: Set<number>; hexes?: number;
    apart?: { from: number; hexes: number; built: Set<number> } }, clear: number[]): number[] {
    const middle = side === 'north' || side === 'south' ? (land.width - 1) / 2 : (land.height - 1) / 2;
    return land.cover.map((cover, c) => ({ c, rank: covers.indexOf(cover), depth: Borders.depth(land, side, c) }))
      .filter(x => x.rank >= 0
        && (shore ? x.depth >= 1 : apart ? x.depth >= this.depths[0]! : this.depths.includes(x.depth))
        && (!apart || (Terrain.distance(land, apart.from, x.c) >= apart.hexes && !apart.built.has(x.c)))
        && clear.every(o => Terrain.distance(land, o, x.c) >= hexes)
        && (!shore || this.shore(land, x.c) || !!Firth.clear(land, x.c, side, keep)))
      .sort((a, b) => a.depth - b.depth || a.rank - b.rank
        || this.off(land, side, a.c, middle) - this.off(land, side, b.c, middle))
      .map(x => x.c);
  }
  static shore(land: Land, c: number): boolean {
    return Terrain.neighbours(land, c).some(n => land.cover[n] === 'sea');
  }
  private static off(land: Land, side: Side, c: number, middle: number): number {
    return Math.abs((side === 'north' || side === 'south' ? Terrain.x(land, c) : Terrain.y(land, c)) - middle);
  }
}
