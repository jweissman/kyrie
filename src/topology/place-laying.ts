import { GraphSolver } from './graph-solver';
import { PartLayout, type LaidOut } from './part-layout';
import type { PlaceGraph } from './place-graph';
import { PlaceSizes } from './place-sizes';

// Where the places of a deep stand, a floor at a time (OR-13782): each floor laid from the place it is first come to
// by, whatever joins it to another left out. up: whether what leaves a floor's run is tried above it first, or below.
export class PlaceLaying {
  // The most rooms of a floor that is worked out from its ways alone, room by room; a larger one, or one with a room of
  // several cells in it, is laid by its parts (PartLayout).
  static readonly small = 12;
  static floors(graph: PlaceGraph): PlaceGraph[] {
    const depth = new Map(graph.places.map(p => [p.id, p.depth]));
    return [...new Set(depth.values())].sort((a, b) => a - b).map(d => {
      const places = graph.places.filter(p => p.depth === d), here = new Set(places.map(p => p.id));
      const first = here.has(graph.entry) ? graph.entry
        : graph.ways.find(w => here.has(w.b) && depth.get(w.a)! < d)?.b ?? places[0]!.id;
      return { entry: first, places, ways: graph.ways.filter(w => here.has(w.a) && here.has(w.b)) };
    });
  }
  // The same places, each of a large floor's as large as it is (PlaceSizes).
  static sized(graph: PlaceGraph, key: string): PlaceGraph {
    const large = this.floors(graph).filter(f => f.places.length > this.small);
    if (!large.length) { return graph; }
    const sized = new Map(large.flatMap(f => PlaceSizes.of(f, key)).map(p => [p.id, p]));
    return { ...graph, places: graph.places.map(p => sized.get(p.id) ?? p) };
  }
  // counted: only whether it can be laid is asked. A small floor may be refused, and a large one never is.
  static laid(graph: PlaceGraph, up = true, counted = false): LaidOut {
    const floors = this.floors(graph).map((f): LaidOut => {
      const spans = PlaceSizes.cells(f.places);
      if (f.places.length <= this.small && !spans.size) { return { cells: GraphSolver.lay(f, up), spans }; }
      return counted ? { cells: new Map(), spans } : PartLayout.lay(f, spans, up);
    });
    return { cells: new Map(floors.flatMap(f => [...f.cells])), spans: new Map(floors.flatMap(f => [...f.spans])) };
  }
}
