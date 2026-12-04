// A region's ways as numbers, for the hours between every two exported places (Geography.distances): each place an
// index, each way an entry in one flat list, and the quickest way from a room to every room it reaches found over
// typed arrays (Dijkstra), not maps of names. The same answers in the same order as the search over names it replaces:
// rooms as near are taken in the order this search first saw them, and the pairs come out in the order first met.
// (That search was a fifth of a second of every start on s0, 4 December: 289 searches over 494 rooms, each step a
// handful of lookups by name.)
export interface GraphEdges { get(from: string): readonly { to: string; ticks: number }[] | undefined }
export class RoomGraph {
  readonly names: string[] = [];
  private readonly index = new Map<string, number>();
  private start = new Int32Array(0);
  private to = new Int32Array(0);
  private ticks = new Float64Array(0);
  // Each search's own: which search last saw and last settled a place, and in what order it saw it.
  private seenBy = new Int32Array(0);
  private doneBy = new Int32Array(0);
  private order = new Int32Array(0);
  private searches = 0;
  private heap = { priority: new Float64Array(0), node: new Int32Array(0), order: new Int32Array(0), size: 0 };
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
    this.seenBy = new Int32Array(n); this.doneBy = new Int32Array(n); this.order = new Int32Array(n);
    this.heap = { priority: new Float64Array(count + 1), node: new Int32Array(count + 1),
      order: new Int32Array(count + 1), size: 0 };
  }
  of(name: string): number {
    let i = this.index.get(name);
    if (i === undefined) { i = this.names.push(name) - 1; this.index.set(name, i); }
    return i;
  }
  // Each place reached from one, nearest first, with its watches (reached: called in that order).
  reach(from: number, reached: (node: number, ticks: number) => void): void {
    const s = ++this.searches, h = this.heap;
    let seen = 0;
    this.seenBy[from] = s; this.order[from] = seen++;
    h.size = 0; this.push(from, 0);
    while (h.size) {
      const node = h.node[0]!, at = h.priority[0]!;
      this.pop();
      if (this.doneBy[node] === s) { continue; }
      this.doneBy[node] = s;
      reached(node, at);
      for (let k = this.start[node]!; k < this.start[node + 1]!; k++) {
        const next = this.to[k]!;
        if (this.doneBy[next] === s) { continue; }
        if (this.seenBy[next] !== s) { this.seenBy[next] = s; this.order[next] = seen++; }
        this.push(next, at + this.ticks[k]!);
      }
    }
  }
  // Least watches first; of as many, the place this search saw first.
  private less(a: number, b: number): boolean {
    const p = this.heap.priority;
    return p[a]! < p[b]! || (p[a] === p[b] && this.heap.order[a]! < this.heap.order[b]!);
  }
  private swap(a: number, b: number) {
    const { priority, node, order } = this.heap;
    const p = priority[a]!, n = node[a]!, o = order[a]!;
    priority[a] = priority[b]!; node[a] = node[b]!; order[a] = order[b]!;
    priority[b] = p; node[b] = n; order[b] = o;
  }
  private push(node: number, priority: number) {
    const h = this.heap;
    let i = h.size++;
    h.priority[i] = priority; h.node[i] = node; h.order[i] = this.order[node]!;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(i, parent)) { break; }
      this.swap(i, parent); i = parent;
    }
  }
  private pop() {
    const h = this.heap, last = --h.size;
    if (!last) { return; }
    h.priority[0] = h.priority[last]!; h.node[0] = h.node[last]!; h.order[0] = h.order[last]!;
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
