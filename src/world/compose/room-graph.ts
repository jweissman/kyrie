// A region's ways as numbers, for the hours between two of its places (RegionWays): each place an index, each way an
// entry in one flat list, and the quickest way from somewhere to every room it reaches found over typed arrays
// (Dijkstra), not maps of names.
export interface GraphEdges { get(from: string): readonly { to: string; ticks: number }[] | undefined }
export class RoomGraph {
  readonly names: string[] = [];
  private readonly index = new Map<string, number>();
  private start = new Int32Array(0);
  private to = new Int32Array(0);
  private ticks = new Float64Array(0);
  // Each search's own: which search last settled a place.
  private doneBy = new Int32Array(0);
  private searches = 0;
  private heap = { priority: new Float64Array(0), node: new Int32Array(0), size: 0 };
  constructor(places: readonly string[], edges: GraphEdges & { keys(): Iterable<string> }) {
    for (const p of places) { this.of(p); }
    for (const from of edges.keys()) { this.of(from); for (const e of edges.get(from) ?? []) { this.of(e.to); } }
    const n = this.names.length, all: { to: number; ticks: number }[][] = this.names.map(() => []);
    for (const from of edges.keys()) {
      all[this.index.get(from)!]!.push(...(edges.get(from) ?? [])
        .map(e => ({ to: this.index.get(e.to)!, ticks: e.ticks })));
    }
    const count = all.reduce((s, a) => s + a.length, 0);
    this.start = new Int32Array(n + 1); this.to = new Int32Array(count); this.ticks = new Float64Array(count);
    let k = 0;
    all.forEach((list, i) => {
      this.start[i] = k;
      for (const e of list) { this.to[k] = e.to; this.ticks[k] = e.ticks; k++; }
    });
    this.start[n] = k;
    this.doneBy = new Int32Array(n);
    // Each start of a search goes in once, and each way at most once after it.
    this.heap = { priority: new Float64Array(count + n), node: new Int32Array(count + n), size: 0 };
  }
  of(name: string): number {
    let i = this.index.get(name);
    if (i === undefined) { i = this.names.push(name) - 1; this.index.set(name, i); }
    return i;
  }
  // Each place reached from any of these, nearest first, with its watches from the nearest of them.
  reach(from: readonly number[], reached: (node: number, ticks: number) => void): void {
    const s = ++this.searches, h = this.heap;
    h.size = 0;
    for (const f of new Set(from)) { this.push(f, 0); }
    while (h.size) {
      const node = h.node[0]!, at = h.priority[0]!;
      this.pop();
      if (this.doneBy[node] === s) { continue; }
      this.doneBy[node] = s;
      reached(node, at);
      for (let k = this.start[node]!; k < this.start[node + 1]!; k++) {
        const next = this.to[k]!;
        if (this.doneBy[next] !== s) { this.push(next, at + this.ticks[k]!); }
      }
    }
  }
  private less(a: number, b: number): boolean { return this.heap.priority[a]! < this.heap.priority[b]!; }
  private swap(a: number, b: number) {
    const { priority, node } = this.heap, p = priority[a]!, n = node[a]!;
    priority[a] = priority[b]!; node[a] = node[b]!;
    priority[b] = p; node[b] = n;
  }
  private push(node: number, priority: number) {
    const h = this.heap;
    let i = h.size++;
    h.priority[i] = priority; h.node[i] = node;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(i, parent)) { break; }
      this.swap(i, parent); i = parent;
    }
  }
  private pop() {
    const h = this.heap, last = --h.size;
    if (!last) { return; }
    h.priority[0] = h.priority[last]!; h.node[0] = h.node[last]!;
    for (let i = 0; ;) {
      const l = 2 * i + 1, r = l + 1;
      let least = i;
      if (l < h.size && this.less(l, least)) { least = l; }
      if (r < h.size && this.less(r, least)) { least = r; }
      if (least === i) { break; }
      this.swap(i, least); i = least;
    }
  }
}
