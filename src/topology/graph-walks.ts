import type { GraphWay, PlaceGraph } from './place-graph';

// One way gone along, from a place to the next.
export interface Leg { way: GraphWay; from: string; to: string }
// The quickest walks over a graph of places, by the minutes its ways take: the same answer for the same graph, since
// of two as quick the one of fewer ways is taken, and then the one whose ways the graph gives first.
export class GraphWalks {
  private readonly out = new Map<string, Leg[]>();
  // made: whether the ways the company makes are open too.
  constructor(readonly graph: PlaceGraph, made = false) {
    for (const p of graph.places) { this.out.set(p.id, []); }
    for (const way of graph.ways.filter(w => made || w.opens !== 'made')) {
      this.from(way.a).push({ way, from: way.a, to: way.b });
      if (!way.oneWay) { this.from(way.b).push({ way, from: way.b, to: way.a }); }
    }
  }
  // The ways out of a place, each as it would be gone.
  from(place: string): Leg[] {
    const legs = this.out.get(place);
    if (!legs) { throw new Error(`No place ${place} in the graph from ${this.graph.entry}`); }
    return legs;
  }
  static minutes(legs: readonly Leg[]): number { return legs.reduce((n, l) => n + l.way.minutes, 0); }
  // The quickest walk from a place to every place that can be come to from it, nearest first; its own is empty.
  walks(from: string): Map<string, Leg[]> {
    const done = new Map<string, Leg[]>(), open = new Map<string, Leg[]>([[from, []]]);
    while (open.size) {
      const [place, legs] = [...open].reduce((best, next) => this.nearer(next[1], best[1]) ? next : best);
      open.delete(place); done.set(place, legs);
      for (const leg of this.from(place).filter(l => !done.has(l.to))) {
        const walk = [...legs, leg], known = open.get(leg.to);
        if (!known || this.nearer(walk, known)) { open.set(leg.to, walk); }
      }
    }
    return done;
  }
  walk(from: string, to: string): Leg[] | undefined { return this.walks(from).get(to); }
  private nearer(a: readonly Leg[], b: readonly Leg[]): boolean {
    const [m, n] = [GraphWalks.minutes(a), GraphWalks.minutes(b)];
    return m < n || (m === n && a.length < b.length);
  }
}
