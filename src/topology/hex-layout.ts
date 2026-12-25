import { GraphWalks } from './graph-walks';
import type { PlaceGraph } from './place-graph';

export type Point = [number, number];
// Where the places of a hex stand on a square of side one, worked out from its ways alone (DR-315, DR-380): the entry
// in the middle, each place out from the place it is walked to by, further out the longer the walk, and what lies
// beyond a place in that place's own share of the round. A place whose side is known (sides: a turn from east, south
// a quarter on) stands out on that side, on the rim where nothing lies past it, and the rest are set between such
// sides. Drawn from the whole graph, so that nothing moves as more of it comes to be known; the same graph always has
// the same answer.
export class HexLayout {
  // How far out the rim is, and the furthest place that is on no known side.
  static readonly rim = 0.46;
  static readonly within = 0.36;
  // The share of the round kept clear to either side of a known side, in whole places.
  static readonly clear = 1;
  static lay(graph: PlaceGraph, sides: ReadonlyMap<string, number> = new Map()): Map<string, Point> {
    const { entry } = graph, walks = new GraphWalks(graph, true).walks(entry), order = [...walks.keys()].slice(1);
    const from = new Map(order.map(p => [p, walks.get(p)!.at(-1)!.from]));
    const at = new Map<string, Point>([[entry, [0.5, 0.5]]]);
    const free = order.filter(p => !sides.has(p)), turns = this.turns(entry, free, from, [...sides.values()]);
    const parts = [[free, this.within, turns], [order.filter(p => sides.has(p)), this.rim, sides]] as const;
    for (const [places, most, turn] of parts) {
      const far = places.reduce((n, p) => Math.max(n, GraphWalks.minutes(walks.get(p)!)), 1);
      for (const p of places) {
        // By the root of its walk, so that what is a few minutes off is not drawn on the entry itself.
        const r = most * Math.sqrt(GraphWalks.minutes(walks.get(p)!) / far), t = turn.get(p)!;
        at.set(p, [this.fixed(0.5 + r * Math.cos(t)), this.fixed(0.5 + r * Math.sin(t))]);
      }
    }
    return at;
  }
  // Each place's turn: the last places out share the round evenly, clear of the known sides, in the order they are
  // walked to from each place; a place between has the middle of those past it.
  private static turns(entry: string, places: readonly string[], from: ReadonlyMap<string, string>,
    sides: readonly number[]): Map<string, number> {
    const past = new Map<string, string[]>();
    for (const p of places) { past.set(from.get(p)!, [...past.get(from.get(p)!) ?? [], p]); }
    const last = this.ends(past, entry).filter(p => p !== entry), open = this.open(last.length, sides);
    const out = new Map<string, number>();
    last.forEach((p, i) => out.set(p, open[i]!));
    for (const p of places.filter(x => !out.has(x))) {
      const own = this.ends(past, p).map(e => out.get(e)!);
      out.set(p, own.reduce((a, b) => a + b, 0) / own.length);
    }
    return out;
  }
  // The last places come to by way of a place; itself, where nothing is past it.
  private static ends(past: ReadonlyMap<string, readonly string[]>, p: string): string[] {
    return past.get(p)?.flatMap(x => this.ends(past, x)) ?? [p];
  }
  // So many turns about the round, evenly, none beside a known side.
  private static open(n: number, sides: readonly number[]): number[] {
    const round = 2 * Math.PI;
    for (let of = n; ; of++) {
      const step = round / of, turns = Array.from({ length: of }, (_, i) => i * step);
      const clear = turns.filter(t => sides.every(s => this.apart(t, s) > step * this.clear / 2));
      if (clear.length >= n) { return clear.slice(0, n); }
    }
  }
  private static apart(a: number, b: number): number {
    const d = Math.abs(a - b) % (2 * Math.PI);
    return Math.min(d, 2 * Math.PI - d);
  }
  private static fixed(n: number): number { return Math.round(n * 1000) / 1000; }
}
