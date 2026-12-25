import { RoomGraph } from './room-graph';

// A region's rooms and ways as they are kept, for the hours between two of its places to be reckoned when they are
// asked for (OR-11294, DR-414): each room with what it is exported as and what its area is ('' where neither is), each
// way with its watches, and every place exported.
export interface WaysKept { rooms: [string, string, string][]; ways: [string, string, number][]; exported: string[] }

// Hours between exported places by the quickest known way (rounded up); an area is as near as its nearest room, and
// places with no way between them are a world apart. Every pair had been reckoned as a country was read, some seventy
// thousand of them, and four hundred asked, to eight places. Now each place asked after is searched for once, back
// along the ways, and holds for whoever asks how far it is.
export class RegionWays {
  static readonly apart = 999;
  private readonly exported: ReadonlySet<string>;
  private readonly to = new Map<string, ReadonlyMap<string, number>>();
  private readonly ofPlace = new Map<string, number[]>();
  private readonly graph: RoomGraph;
  constructor(readonly kept: WaysKept) {
    this.exported = new Set(kept.exported);
    const back = new Map<string, { to: string; ticks: number }[]>();
    for (const [from, to, ticks] of kept.ways) {
      const into = back.get(to) ?? []; into.push({ to: from, ticks }); back.set(to, into);
    }
    this.graph = new RoomGraph(kept.rooms.map(r => r[0]), back);
    for (const [room, self, area] of kept.rooms) {
      for (const place of [self, area].filter(Boolean)) {
        const rooms = this.ofPlace.get(place) ?? []; rooms.push(this.graph.of(room)); this.ofPlace.set(place, rooms);
      }
    }
  }
  // The hours from one place to another, both of this region; nothing where either is not, or they are one.
  hours(from: string, to: string): number | undefined {
    if (from === to || !this.exported.has(from) || !this.exported.has(to)) { return undefined; }
    return this.reaching(to).get(from) ?? RegionWays.apart;
  }
  private reaching(to: string): ReadonlyMap<string, number> {
    const had = this.to.get(to);
    if (had) { return had; }
    const least = new Map<number, number>(), hours = new Map<string, number>();
    this.graph.reach(this.ofPlace.get(to) ?? [], (room, ticks) => { least.set(room, ticks); });
    for (const [place, rooms] of this.ofPlace) {
      const near = rooms.reduce((m, r) => Math.min(m, least.get(r) ?? Infinity), Infinity);
      if (near < Infinity) { hours.set(place, Math.ceil(near / 6)); }
    }
    this.to.set(to, hours);
    return hours;
  }
}
