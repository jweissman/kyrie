import { GraphSolver, type Cell } from './graph-solver';
import type { PlaceGraph } from './place-graph';

// Where the places of a deep stand, a floor at a time (OR-13782): each floor laid from the place it is first come to
// by, whatever joins it to another left out. up: whether what leaves a floor's run is tried above it first, or below.
export class PlaceLaying {
  static floors(graph: PlaceGraph): PlaceGraph[] {
    const depth = new Map(graph.places.map(p => [p.id, p.depth]));
    return [...new Set(depth.values())].sort((a, b) => a - b).map(d => {
      const places = graph.places.filter(p => p.depth === d), here = new Set(places.map(p => p.id));
      const first = here.has(graph.entry) ? graph.entry
        : graph.ways.find(w => here.has(w.b) && depth.get(w.a)! < d)?.b ?? places[0]!.id;
      return { entry: first, places, ways: graph.ways.filter(w => here.has(w.a) && here.has(w.b)) };
    });
  }
  static cells(graph: PlaceGraph, up = true): Map<string, Cell> {
    return new Map(this.floors(graph).flatMap(f => [...GraphSolver.lay(f, up)]));
  }
}
