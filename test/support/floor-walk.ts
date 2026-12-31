import type { Module } from 'kyr-lang';
import { FloorSheets, type FloorSheet } from '../../src/presentation/floor-sheet';
import type { Chart } from '../../src/presentation/screen-types';
import { ModuleGraph } from '../../src/topology/module-graph';
import type { GraphWay } from '../../src/topology/place-graph';
import { WrittenFloors } from './written-floors';

// A floor walked room by room, its sheet laid at each step (OR-13872): the plan has the rooms come to and no other, and
// every step's is the one before with something added, whatever was hidden being found after all the rest.
export class FloorWalk {
  private readonly ways: GraphWay[];
  readonly been = new Set<string>();
  readonly found = new Set<string>();
  constructor(private readonly module: Module) { this.ways = ModuleGraph.of(module, '').ways; }
  // The ways from where they have been, but those not found yet.
  known(): GraphWay[] {
    return this.ways.filter(w => (this.been.has(w.a) || this.been.has(w.b)) && (w.opens !== 'found' || this.found.has(w.id)));
  }
  chart(here: string): Chart {
    const places = new Set([...this.been, ...this.known().flatMap(w => [w.a, w.b])]);
    return { places: [...places].map(id => ({ id, name: id, x: 0, y: 0, visited: this.been.has(id), here: id === here, area: '' })),
      edges: this.known().map(w => ({ id: w.id, name: w.id, from: w.a, to: w.b, status: 'open', oneWay: false, explored: false })) };
  }
  sheet(here: string): FloorSheet {
    this.been.add(here);
    return FloorSheets.of(this.module, this.chart(here), id => WrittenFloors.of(this.module, id))!;
  }
  // The next room of the floor a known way leads to; or, where there is none, what was hidden from here is found.
  next(rooms: ReadonlySet<string>): string | undefined {
    const on = this.known().flatMap(w => [w.a, w.b]).find(id => rooms.has(id) && !this.been.has(id));
    const hidden = this.ways.filter(w => w.opens === 'found' && !this.found.has(w.id) && (this.been.has(w.a) || this.been.has(w.b)));
    if (on !== undefined || !hidden.length) { return on; }
    for (const w of hidden) { this.found.add(w.id); }
    return this.next(rooms) ?? [...this.been].at(-1);
  }
}
