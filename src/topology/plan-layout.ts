import { Caches } from 'kyr-lang';
import { PlanSketch, type Cell, type Tie } from './plan-sketch';

export type { Cell, Tie } from './plan-sketch';
// Where the places of a plan stand, worked out from the ways between them alone (DR-315, OR-9202): each on a cell of
// its own, places a way joins beside each other, no way drawn over a place or across another where that can be had, a
// way that says which side it runs to drawn that way, and the foot of a stair below its head. What cannot all be had is
// drawn as near to it as can be: no set of ways is refused. The places and the ways are taken in the order of their
// names, so the same ones always stand the same, whatever order they were written in. A drawing, and nothing else: no
// rule of play, no way's length and no fact of the world is read from it.
export class PlanLayout {
  // How many part-made drawings are carried on from each place to the next, and how often the best of them is gone
  // over again, place by place, for one that would stand better elsewhere.
  static readonly kept = 12;
  static readonly rounds = 6;
  // The columns a drawing of parts no way joins is set out in, where its widest part is no wider.
  static readonly across = 4;
  // The drawings last asked for, by what they were drawn from.
  private static readonly drawn = Caches.make<string, ReadonlyMap<string, Cell>>({ name: 'plans laid out',
    layer: 'runtime', scope: 'process', weigh: PlanLayout.weighed, most: 512 });
  private static weighed(this: void, from: string, cells: ReadonlyMap<string, Cell>): number {
    return Caches.text(from) + 96 * cells.size;
  }
  // stand: the places that stand already, each kept on its cell, the rest set about them and never between.
  static of(places: readonly string[], ways: readonly Tie[], stand: ReadonlyMap<string, Cell> = new Map()):
    ReadonlyMap<string, Cell> {
    const ids = [...new Set([...places, ...stand.keys()])].sort(), held = new Set(ids);
    const ties = ways.filter(w => held.has(w.a) && held.has(w.b) && w.a !== w.b).map(w => this.turned(w))
      .sort((p, q) => this.key(p) < this.key(q) ? -1 : 1)
      .filter((w, i, all) => !i || this.key(w) !== this.key(all[i - 1]!));
    const from = [ids.join(' '), ties.map(t => this.key(t)).join(' '), [...stand].sort().join(' ')].join('|');
    const was = this.drawn.get(from);
    if (was) { return was; }
    const cells = stand.size ? this.about(stand, ids, ties)
      : this.set(this.parts(ids, ties).map(part => this.part(part, ties)));
    this.drawn.set(from, cells);
    return cells;
  }
  // The places that stand already, those joined to them set about them, and the rest below them all.
  private static about(stand: ReadonlyMap<string, Cell>, ids: readonly string[], ties: readonly Tie[]):
    ReadonlyMap<string, Cell> {
    if (ids.length === stand.size) { return stand; }
    const { joined, next } = this.reach([...stand.keys()].sort(), ids, ties);
    const drawn = this.part(this.ordered([...joined].sort(), next, stand), ties, stand);
    const left = this.parts(ids.filter(id => !joined.has(id)), ties);
    const below = this.set(left.map(part => this.part(part, ties)));
    const y = this.farthest(drawn, 1) + 1, x = [...drawn.values()].reduce((n, c) => Math.min(n, c[0]), Infinity);
    return new Map([...drawn, ...[...below].map(([id, c]) => [id, [c[0] + x, c[1] + y]] as const)]);
  }
  // Every place some can be come to from, by the ways, and the places each is joined to.
  private static reach(from: readonly string[], ids: readonly string[], ties: readonly Tie[]) {
    const next = new Map(ids.map(id => [id, [] as string[]])), joined = new Set(from);
    for (const { a, b } of ties) { next.get(a)?.push(b); next.get(b)?.push(a); }
    // (A set gone through as it grows.)
    for (const p of joined) { for (const n of next.get(p)!) { joined.add(n); } }
    return { joined, next };
  }
  // A way said from whichever of its ends comes first by name, so that the two ways of writing it are one.
  private static turned(w: Tie): Tie {
    if (w.a < w.b) { return w; }
    return { a: w.b, b: w.a, ...w.runs ? { runs: [-w.runs[0], -w.runs[1]] as const } : {},
      ...w.falls ? { falls: -w.falls as 1 | -1 } : {} };
  }
  private static key(w: Tie): string { return `${w.a}>${w.b}:${w.runs?.join(',') ?? ''}:${w.falls ?? ''}`; }
  // The places in parts, each of those its ways join, the largest first.
  static parts(ids: readonly string[], ties: readonly Tie[]): string[][] {
    const done = new Set<string>(), out: string[][] = [], held = new Set(ids);
    const own = ties.filter(t => held.has(t.a) && held.has(t.b));
    for (const id of ids) {
      if (done.has(id)) { continue; }
      const { joined, next } = this.reach([id], ids, own);
      for (const p of joined) { done.add(p); }
      out.push(this.ordered([...joined].sort(), next));
    }
    return out.sort((a, b) => b.length - a.length);
  }
  // In what order the places of a part are set: the one with most ways first, then always the one most joined to those
  // set already; after those that stand, where any do.
  private static ordered(part: readonly string[], next: ReadonlyMap<string, readonly string[]>,
    stand: ReadonlyMap<string, Cell> = new Map()): string[] {
    const out = part.filter(p => stand.has(p)), left = new Set(part.filter(p => !stand.has(p)));
    const ways = new Map([...left].map(p => [p, new Set(next.get(p)).size]));
    const joined = new Map([...left].map(p => [p, [...new Set(next.get(p))].filter(n => stand.has(n)).length]));
    while (left.size) {
      const best = [...left].reduce((a, b) => joined.get(b)! > joined.get(a)!
        || (joined.get(b) === joined.get(a) && ways.get(b)! > ways.get(a)!) ? b : a);
      left.delete(best); out.push(best);
      for (const n of new Set(next.get(best))) { if (left.has(n)) { joined.set(n, joined.get(n)! + 1); } }
    }
    return out;
  }
  // One part drawn: each place set in turn, the best few drawings so far carried on, and the best of them mended.
  private static part(ids: readonly string[], ties: readonly Tie[], stand?: ReadonlyMap<string, Cell>):
    ReadonlyMap<string, Cell> {
    let best = [PlanSketch.begun(ids, ties, stand)];
    for (let i = stand?.size ?? 1; i < ids.length; i++) { best = this.next(best, i); }
    return best[0]!.mended(this.rounds).cells();
  }
  // The best few drawings with one place more: each cell it might be set on tried in the order of the least it could
  // cost, until no other could be among them.
  private static next(from: readonly PlanSketch[], i: number): PlanSketch[] {
    const tries = from.flatMap(s => s.near(i).map(cell => ({ s, cell, least: s.least(i, cell), cost: 0 })))
      .sort((a, b) => a.least - b.least);
    const best: typeof tries = [];
    for (const t of tries) {
      if (best.length === this.kept && t.least >= best.at(-1)!.cost) { break; }
      t.cost = t.s.with(i, t.cell);
      const at = best.findIndex(b => b.cost > t.cost);
      if (at >= 0) { best.splice(at, 0, t); } else { best.push(t); }
      if (best.length > this.kept) { best.pop(); }
    }
    return best.map(t => t.s.set(i, t.cell, t.cost));
  }
  // The nearest free cell to one, the one lying most nearly toward a side where several are as near.
  static beside([x, y]: Cell, taken: ReadonlySet<string>, toward: Cell = [1, 0]): Cell {
    for (let r = 1; ; r++) {
      const free = PlanSketch.round(r).filter(([dx, dy]) => !taken.has(`${x + dx},${y + dy}`));
      if (free.length) {
        const [dx, dy] = free.reduce((a, b) => this.along(b, toward) > this.along(a, toward) + 1e-9 ? b : a);
        return [x + dx, y + dy];
      }
    }
  }
  // How nearly a step goes toward a side.
  private static along([dx, dy]: Cell, [tx, ty]: Cell): number { return (dx * tx + dy * ty) / Math.hypot(dx, dy); }
  // The parts set out together, the largest first, in rows no wider than the widest of them needs.
  private static set(parts: readonly ReadonlyMap<string, Cell>[]): ReadonlyMap<string, Cell> {
    const out = new Map<string, Cell>(), most = parts.reduce((n, p) => Math.max(n, this.size(p)[0]), this.across);
    let x = 0, y = 0, tall = 0;
    for (const part of parts) {
      const [w, h] = this.size(part);
      if (x + w > most) { x = 0; y += tall; tall = 0; }
      for (const [id, c] of part) { out.set(id, [c[0] + x, c[1] + y]); }
      x += w; tall = Math.max(tall, h);
    }
    return out;
  }
  private static size(part: ReadonlyMap<string, Cell>): Cell {
    return [this.farthest(part, 0) + 1, this.farthest(part, 1) + 1];
  }
  // The last column (0) or row (1) any of its places is on.
  static farthest(cells: ReadonlyMap<string, Cell>, i: 0 | 1): number {
    return [...cells.values()].reduce((n, c) => Math.max(n, c[i]), -Infinity);
  }
}
