export type Cell = readonly [x: number, y: number];
// A way between two places, as a drawing of them reads it. runs: which way b lies from a, as a step east and south,
// where the way says; falls: whether b is below a (1) or above it (-1), where it goes up or down.
export interface Tie { a: string; b: string; runs?: readonly [number, number]; falls?: 1 | -1 }
interface Drawn { a: number; b: number; runs?: readonly [number, number]; falls?: 1 | -1 }
// What a drawing is of: its places, its ways, those of each place, and how many of the places, the first of them, stand
// already.
interface Drawing { ids: readonly string[]; ties: readonly Drawn[]; own: readonly (readonly Drawn[])[]; stood: number }

// A drawing of a plan being made (PlanLayout): the places set so far, each on its cell, and what the drawing costs, by
// how far it is from every way short, straight, uncrossed and lying as it says.
export class PlanSketch {
  // What each fault costs: a way a cell longer than from one place to the next, or slanting; a way over a place; two
  // ways that cross; a way that runs to the wrong side, at its worst; a stair's foot beside its head, or above it; and
  // the ground the drawing covers, by the cell, and by the row and column past what a small screen shows well.
  private static readonly price = { stretch: 20, over: 80, cross: 50, side: 90, level: 30, area: 2, past: 12 };
  static readonly wide = 4;
  static readonly tall = 6;
  private constructor(private readonly of: Drawing, private readonly at: readonly (Cell | undefined)[],
    readonly cost: number) {}
  // The first place set, or those that stand already (the first of the ids, never moved), and the rest to come.
  static begun(ids: readonly string[], ties: readonly Tie[], stand?: ReadonlyMap<string, Cell>): PlanSketch {
    const index = new Map(ids.map((id, i) => [id, i]));
    const drawn = ties.flatMap(({ a, b, ...how }) => {
      const i = index.get(a), j = index.get(b);
      return i !== undefined && j !== undefined ? [{ ...how, a: i, b: j }] : [];
    });
    const own = ids.map((_, i) => drawn.filter(t => t.a === i || t.b === i));
    return new PlanSketch({ ids, ties: drawn, own, stood: stand?.size ?? 0 },
      ids.map((id, i): Cell | undefined => stand ? stand.get(id) : i ? undefined : [0, 0]), 0);
  }
  // Where each place stands, from the top left corner of them all, or from where those stood that did already.
  cells(): ReadonlyMap<string, Cell> {
    const [x, y] = this.of.stood ? [0, 0] : this.box(this.at);
    return new Map(this.of.ids.map((id, i) => [id, [this.at[i]![0] - x, this.at[i]![1] - y] as const]));
  }
  // The free cells a place might be set on: about each place set already that a way joins it to, and further out while
  // there are none.
  near(i: number): Cell[] {
    const taken = new Set(this.at.flatMap(c => c ? [`${c[0]},${c[1]}`] : [])), out: Cell[] = [];
    const beside = this.of.own[i]!.map(t => this.at[t.a === i ? t.b : t.a]).filter(c => c !== undefined);
    for (let r = 1; beside.length && (r <= PlanSketch.about || !out.length); r++) {
      for (const [x, y] of beside) {
        for (const [dx, dy] of PlanSketch.round(r)) {
          const cell: Cell = [x + dx, y + dy], key = `${cell[0]},${cell[1]}`;
          if (!taken.has(key)) { taken.add(key); out.push(cell); }
        }
      }
    }
    return out;
  }
  private static readonly about = 2;
  // The cells so many steps from one, the straight ways first: onward, down, back, up, and those between.
  private static readonly rounds: Cell[][] = [];
  static round(r: number): readonly Cell[] {
    return this.rounds[r] ??= Array.from({ length: 2 * r + 1 }, (_, i) => i - r).flatMap(dy =>
      Array.from({ length: 2 * r + 1 }, (_, i): Cell => [i - r, dy])).filter(([x, y]) =>
      Math.max(Math.abs(x), Math.abs(y)) === r).sort((a, b) => this.off(a) - this.off(b));
  }
  private static off([x, y]: Cell): number {
    return 10 * (Math.abs(x) + Math.abs(y)) + (x > 0 ? 0 : y > 0 ? 1 : x < 0 ? 2 : 3);
  }
  // What the drawing would cost with a place set on a cell; and the least it could, its ways' lengths counted alone.
  with(i: number, cell: Cell): number {
    const at = [...this.at], was = PlanSketch.ground(this.box(at));
    at[i] = cell;
    return this.cost + this.faults(at, i) + PlanSketch.ground(this.box(at)) - was;
  }
  least(i: number, [x, y]: Cell): number {
    let steps = 0;
    for (const t of this.of.own[i]!) {
      const by = this.at[t.a === i ? t.b : t.a];
      if (by) { steps += Math.abs(by[0] - x) + Math.abs(by[1] - y) - 1; }
    }
    return this.cost + PlanSketch.price.stretch * steps;
  }
  set(i: number, cell: Cell, cost: number): PlanSketch {
    const at = [...this.at];
    at[i] = cell;
    return new PlanSketch(this.of, at, cost);
  }
  // Gone over place by place, each with something amiss moved to a free cell about its neighbours, or changed about
  // with another, while the drawing is the better for it.
  mended(rounds: number): PlanSketch {
    const at = [...this.at], amiss: number[] = [];
    let cost = this.whole(at);
    for (let round = 0, better = true; better && round < rounds; round++) {
      better = false;
      for (let i = this.of.stood; i < at.length; i++) {
        const next = this.moved(at, i, cost, amiss);
        if (next < cost) { cost = next; better = true; amiss.length = 0; }
      }
    }
    return new PlanSketch(this.of, at, cost);
  }
  // The best move of one place, made where it betters the drawing; what the drawing costs then. amiss: what each place
  // costs where it stands, as far as it is reckoned since the last one moved.
  private moved(at: (Cell | undefined)[], i: number, cost: number, amiss: number[]): number {
    const from = at[i]!, own = amiss[i] ??= this.faults(at, i), without = cost - own - PlanSketch.ground(this.box(at));
    if (!own) { return cost; }
    let best = cost, to: { cell: Cell; j?: number } | undefined;
    for (const cell of new PlanSketch(this.of, at, without).near(i)) {
      if (this.least(i, cell) - this.cost + without >= best) { continue; }
      at[i] = cell;
      const now = without + this.faults(at, i) + PlanSketch.ground(this.box(at));
      if (now < best) { best = now; to = { cell }; }
    }
    at[i] = from;
    // Changed about with another, the ground it covers is the same. The two cost no more now than each does by itself,
    // and no less then than their ways' lengths: most are passed over by that alone.
    for (let j = this.of.stood; j < at.length; j++) {
      if (j === i) { continue; }
      const other = at[j]!, both = own + (amiss[j] ??= this.faults(at, j));
      at[i] = other; at[j] = from;
      const least = cost - both + this.length(at, i) + this.length(at, j, i);
      at[i] = from; at[j] = other;
      if (least >= best) { continue; }
      const apart = cost - this.faults(at, i, j);
      if (apart >= best) { continue; }
      at[i] = other; at[j] = from;
      const now = apart + this.faults(at, i, j);
      if (now < best) { best = now; to = { cell: other, j }; }
      at[i] = from; at[j] = other;
    }
    if (to) { if (to.j !== undefined) { at[to.j] = from; } at[i] = to.cell; }
    return best;
  }
  // What the ways of one place cost by their length alone, but those to one other.
  private length(at: readonly (Cell | undefined)[], i: number, but = -1): number {
    let steps = 0;
    for (const t of this.of.own[i]!) {
      const p = at[t.a], q = at[t.b];
      if (p && q && t.a !== but && t.b !== but) { steps += Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) - 1; }
    }
    return PlanSketch.price.stretch * steps;
  }
  private whole(at: readonly (Cell | undefined)[]): number {
    let cost = PlanSketch.ground(this.box(at));
    for (const [n, t] of this.of.ties.entries()) {
      cost += this.alone(at, t);
      for (let m = n + 1; m < this.of.ties.length; m++) { cost += this.crossed(at, t, this.of.ties[m]!); }
    }
    return cost;
  }
  // What the ways of one place cost as they are drawn, or of two, and what it costs the others by where it stands.
  private faults(at: readonly (Cell | undefined)[], i: number, j = i): number {
    const { ties } = this.of;
    let cost = 0;
    for (let n = 0; n < ties.length; n++) {
      const t = ties[n]!;
      if (!at[t.a] || !at[t.b]) { continue; }
      if (!PlanSketch.joins(t, i, j)) {
        if (PlanSketch.on(at[i]!, at[t.a]!, at[t.b]!)) { cost += PlanSketch.price.over; }
        if (j !== i && PlanSketch.on(at[j]!, at[t.a]!, at[t.b]!)) { cost += PlanSketch.price.over; }
        continue;
      }
      cost += this.alone(at, t);
      for (let m = 0; m < ties.length; m++) {
        if (m > n || !PlanSketch.joins(ties[m]!, i, j)) { cost += this.crossed(at, t, ties[m]!); }
      }
    }
    return cost;
  }
  private static joins(t: Drawn, i: number, j: number): boolean {
    return t.a === i || t.b === i || t.a === j || t.b === j;
  }
  // What one way costs, but for those that cross it.
  private alone(at: readonly (Cell | undefined)[], t: Drawn): number {
    const p = at[t.a]!, q = at[t.b]!, dx = q[0] - p[0], dy = q[1] - p[1], { stretch, over, level } = PlanSketch.price;
    let cost = stretch * (Math.abs(dx) + Math.abs(dy) - 1);
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      for (let k = 0; k < at.length; k++) {
        if (at[k] && k !== t.a && k !== t.b && PlanSketch.on(at[k]!, p, q)) { cost += over; }
      }
    }
    if (t.runs) { cost += PlanSketch.aside(t.runs, [dx, dy]); }
    if (t.falls) { cost += dy * t.falls > 0 ? 0 : dy ? 2 * level : level; }
    return cost;
  }
  // How far from the side it says a way runs: nothing within an eighth of a turn, the whole of it the other way about.
  private static aside(said: Cell, drawn: Cell): number {
    const cos = (said[0] * drawn[0] + said[1] * drawn[1]) / (Math.hypot(...said) * Math.hypot(...drawn));
    return cos > 0.9 ? 0 : Math.round(this.price.side * (1.3 - cos) / 2);
  }
  private crossed(at: readonly (Cell | undefined)[], s: Drawn, t: Drawn): number {
    if (s.a === t.a || s.a === t.b || s.b === t.a || s.b === t.b) { return 0; }
    const p = at[s.a], q = at[s.b], r = at[t.a], u = at[t.b], { clear, turn } = PlanSketch;
    if (!p || !q || !r || !u || clear(p[0], q[0], r[0], u[0]) || clear(p[1], q[1], r[1], u[1])) { return 0; }
    return turn(p, q, r) * turn(p, q, u) < 0 && turn(r, u, p) * turn(r, u, q) < 0 ? PlanSketch.price.cross : 0;
  }
  // Whether two spans of a row or a column are clear of each other: most ways of a plan are, and none of those cross.
  private static clear(this: void, a: number, b: number, c: number, d: number): boolean {
    return (a > b ? a : b) < (c < d ? c : d) || (c > d ? c : d) < (a < b ? a : b);
  }
  // Which side of the line from one cell to another a third is on: below nothing, above it, or nothing on the line.
  private static turn(this: void, a: Cell, b: Cell, c: Cell): number {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }
  // Whether a cell lies on the line between two others.
  private static on(c: Cell, p: Cell, q: Cell): boolean {
    return (q[0] - p[0]) * (c[1] - p[1]) === (q[1] - p[1]) * (c[0] - p[0])
      && (c[0] - p[0]) * (c[0] - q[0]) + (c[1] - p[1]) * (c[1] - q[1]) < 0;
  }
  private box(at: readonly (Cell | undefined)[]): [number, number, number, number] {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const c of at) {
      if (c) { x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[0]); y1 = Math.max(y1, c[1]); }
    }
    return [x0, y0, x1, y1];
  }
  private static ground([x0, y0, x1, y1]: [number, number, number, number]): number {
    const w = x1 - x0 + 1, h = y1 - y0 + 1, { area, past } = this.price;
    return area * w * h + past * (Math.max(0, w - this.wide) + Math.max(0, h - this.tall));
  }
}
