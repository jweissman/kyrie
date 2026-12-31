import type { PlaceGraph } from './place-graph';
import { GraphWalks, type Leg } from './graph-walks';

// What shape a graph of places is, in numbers (DR-380; OR-10896, the owner's "less wandering/circularity in general --
// more structure").
export interface Shape {
  places: number;
  // Places with one neighbour: whoever goes there comes back by the way they went.
  deadEnds: number;
  // Ways round: pairs of places joined over and above those that hold the whole together.
  loops: number;
  // Of the deepest storey, the place longest to come to from the entry; the quickest walk there and the quickest home.
  deepest: string; inMinutes: number; inWays: number; homeMinutes: number; homeWays: number;
  // Of the ways home, how many were gone along on the way in.
  homeAgain: number;
  // The quickest home once the company has made every way there is to make.
  madeMinutes: number; madeWays: number;
  // A walk that sees every place and comes home: the ways gone along, and how many had been gone along before.
  allWays: number; allAgain: number;
}
export class ShapeReading {
  static of(graph: PlaceGraph): Shape {
    const walks = new GraphWalks(graph), made = new GraphWalks(graph, true);
    const { deepest, legs } = this.deepest(graph, walks);
    const home = this.gone(graph, walks.walk(deepest, graph.entry), deepest);
    const short = made.walk(deepest, graph.entry)!, all = this.whole(graph, walks);
    const back = new Set(legs.map(l => l.way.id));
    return { ...this.counted(graph), deepest,
      inMinutes: GraphWalks.minutes(legs), inWays: legs.length, homeMinutes: GraphWalks.minutes(home),
      homeWays: home.length, homeAgain: home.filter(l => back.has(l.way.id)).length,
      madeMinutes: GraphWalks.minutes(short), madeWays: short.length, allWays: all.length, allAgain: this.again(all) };
  }
  // What is counted of it with no walk gone, however large it is.
  static counted(graph: PlaceGraph): Pick<Shape, 'places' | 'deadEnds' | 'loops'> {
    const joined = this.neighbours(graph), pairs = [...joined.values()].reduce((n, next) => n + next.size, 0) / 2;
    return { places: graph.places.length,
      deadEnds: graph.places.filter(p => p.id !== graph.entry && joined.get(p.id)!.size === 1).length,
      loops: pairs - graph.places.length + 1 };
  }
  // Each place's neighbours by the ways open or to be found; two ways between the same two places are one.
  private static neighbours(graph: PlaceGraph): Map<string, Set<string>> {
    const joined = new Map(graph.places.map(p => [p.id, new Set<string>()]));
    for (const { a, b } of graph.ways.filter(w => w.opens !== 'made' && w.a !== w.b)) {
      joined.get(a)!.add(b); joined.get(b)!.add(a);
    }
    return joined;
  }
  private static deepest(graph: PlaceGraph, walks: GraphWalks): { deepest: string; legs: Leg[] } {
    const reached = walks.walks(graph.entry), lost = graph.places.filter(p => !reached.has(p.id));
    if (lost.length) { throw new Error(`No way from ${graph.entry} to ${lost.map(p => p.id).join(', ')}`); }
    const bottom = graph.places.reduce((n, p) => Math.max(n, p.depth), 0);
    return graph.places.filter(p => p.depth === bottom).map(p => ({ deepest: p.id, legs: reached.get(p.id)! }))
      .reduce((far, next) => GraphWalks.minutes(next.legs) > GraphWalks.minutes(far.legs) ? next : far);
  }
  private static gone(graph: PlaceGraph, legs: Leg[] | undefined, from: string): Leg[] {
    if (!legs) { throw new Error(`No way home to ${graph.entry} from ${from}`); }
    return legs;
  }
  // Every place seen, the nearest unseen of the storey the company stands on first, then the nearest of any; then
  // home. Nobody plays so; it is the same walk of every shape, so that two can be set side by side.
  static whole(graph: PlaceGraph, walks = new GraphWalks(graph)): Leg[] {
    const depth = new Map(graph.places.map(p => [p.id, p.depth])), seen = new Set([graph.entry]), gone: Leg[] = [];
    let here = graph.entry;
    while (seen.size < graph.places.length) {
      const reached = [...walks.walks(here)].filter(([place]) => !seen.has(place));
      const next = reached.find(([place]) => depth.get(place) === depth.get(here)) ?? reached[0];
      if (!next) { throw new Error(`No way on from ${here} to ${graph.places.length - seen.size} places unseen`); }
      for (const leg of next[1]) { gone.push(leg); seen.add(leg.to); }
      here = next[0];
    }
    return [...gone, ...this.gone(graph, walks.walk(here, graph.entry), here)];
  }
  private static again(legs: readonly Leg[]): number {
    const gone = new Set<string>();
    return legs.filter(l => gone.size === gone.add(l.way.id).size).length;
  }
}
