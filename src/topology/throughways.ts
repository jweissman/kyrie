import type { PlaceGraph } from './place-graph';

// Going through a graph from its entry to a place further in (a level's way down), and home: whether the walk is a
// choice, and whether it need be walked twice (OR-10896).
export class Throughways {
  private readonly next = new Map<string, Set<string>>();
  constructor(readonly graph: PlaceGraph, readonly to: string) {
    for (const p of graph.places) { this.next.set(p.id, new Set()); }
    for (const w of graph.ways.filter(x => x.opens !== 'made')) {
      this.next.get(w.a)!.add(w.b);
      if (!w.oneWay) { this.next.get(w.b)!.add(w.a); }
    }
  }
  // Every walk from one place to another that comes to no place twice.
  walks(from: string, to: string, been: readonly string[] = []): string[][] {
    if (from === to) { return [[to]]; }
    const gone = [...been, from];
    return [...this.next.get(from)!].filter(n => !gone.includes(n))
      .flatMap(n => this.walks(n, to, gone).map(rest => [from, ...rest]));
  }
  // Whether there is a way in and a way home that share no place between the two ends.
  round(): boolean {
    const { entry } = this.graph, home = this.walks(this.to, entry);
    return this.walks(entry, this.to).some(into => {
      const between = new Set(into.slice(1, -1));
      return home.some(back => !back.slice(1, -1).some(p => between.has(p)) && (between.size > 0 || back.length > 2));
    });
  }
  // The places on the way in where there is more than one way on, each with the places its ways lead to.
  forks(): Map<string, string[]> {
    const on = new Map<string, Set<string>>();
    for (const walk of this.walks(this.graph.entry, this.to)) {
      walk.slice(0, -1).forEach((p, i) => on.set(p, (on.get(p) ?? new Set()).add(walk[i + 1]!)));
    }
    return new Map([...on].filter(([, ways]) => ways.size > 1).map(([p, ways]) => [p, [...ways]]));
  }
}
