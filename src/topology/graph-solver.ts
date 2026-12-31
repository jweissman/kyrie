import type { PlaceGraph } from './place-graph';

export type Cell = [number, number];
// Where the places of a small graph stand, worked out from its ways alone (DR-315, DR-380): each place on a cell of
// its own, the entry at (0, 1) and the rest from it rightward, places a way joins beside each other, so that a drawn
// way crosses no other. Where that cannot be had for all, the least total stretch that can. A way gone one way only,
// or opened from one end alone (a chute, a rope let down), may be drawn as long as it needs. The same graph, turned
// the same way, always has the same answer.
export class GraphSolver {
  static readonly rows = 4;
  // The most a level's ways may stretch past neighbouring cells, all together, before its shape is refused.
  static readonly slack = 2;
  // How many cells are tried before the best found so far is taken.
  static readonly tries = 20000;
  private readonly at = new Map<string, Cell>();
  private best?: { stretch: number; cells: Map<string, Cell> };
  private tried = 0;
  private readonly order: string[];
  // up: whether what leaves the run is tried above it first, or below.
  private constructor(private readonly graph: PlaceGraph, private readonly up: boolean) { this.order = this.ordered(); }
  static lay(graph: PlaceGraph, up = true): Map<string, Cell> {
    const solver = new GraphSolver(graph, up);
    if (solver.order.length < graph.places.length) {
      throw new Error(`No drawing of the shape from ${graph.entry}: no way joins ${graph.places
        .filter(p => !solver.order.includes(p.id)).map(p => p.id).join(', ')}`);
    }
    solver.at.set(graph.entry, [0, 1]);
    solver.place(1, 0);
    if (!solver.best || solver.best.stretch > this.slack) {
      throw new Error(`No drawing of the shape from ${graph.entry} keeps its ways within ${this.slack} cells of true`
        + ` (${solver.best ? `${solver.best.stretch} at best` : 'none found'}): ${graph.ways.map(w => w.id).join(', ')}`);
    }
    return solver.best.cells;
  }
  // The places in the order they are come to from the entry, by ways that go both ways.
  private ordered(): string[] {
    const out = [this.graph.entry];
    for (const here of out) {
      for (const w of this.fixed()) {
        const there = w.a === here ? w.b : w.b === here ? w.a : undefined;
        if (there && !out.includes(there)) { out.push(there); }
      }
    }
    return out;
  }
  private fixed() { return this.graph.ways.filter(w => !w.oneWay && !w.openedAt && w.a !== w.b); }
  private place(n: number, stretch: number): void {
    if (this.best && (stretch >= this.best.stretch || this.tried > GraphSolver.tries)) { return; }
    const id = this.order[n];
    if (!id) { this.best = { stretch, cells: new Map(this.at) }; return; }
    const beside = this.fixed().flatMap(w => w.a === id ? [w.b] : w.b === id ? [w.a] : [])
      .map(p => this.at.get(p)).filter(c => !!c);
    for (const cell of this.near(beside[0]!)) {
      this.tried++;
      this.at.set(id, cell);
      this.place(n + 1, stretch + beside.reduce((sum, b) => sum + GraphSolver.apart(cell, b) - 1, 0));
      this.at.delete(id);
    }
  }
  private static apart(a: Cell, b: Cell): number { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
  // The free cells about one, onward first, then to either side of the run, then back, then a cell further.
  private near([x, y]: Cell): Cell[] {
    const v = this.up ? -1 : 1, taken = [...this.at.values()];
    const steps: Cell[] = [[1, 0], [0, v], [0, -v], [-1, 0], [1, v], [1, -v], [2, 0], [0, 2 * v], [0, -2 * v]];
    return steps.map(([dx, dy]): Cell => [x + dx, y + dy]).filter(([cx, cy]) => cx >= 0 && cy >= 0
      && cy < GraphSolver.rows && !taken.some(([tx, ty]) => tx === cx && ty === cy));
  }
}
