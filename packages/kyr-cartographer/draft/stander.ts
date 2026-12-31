import type { Box, Point, Side } from '../src/index';
import { Blocks, type Block } from './blocks';
import { Plot } from './plot';

export interface StandRoom { id: string; size: Point; open?: boolean; per?: number; round?: true; apse?: true; before?: true; run?: true; run_about?: true; pinned?: Box; from?: Side }
export interface StandWay { id: string; a: string; b: string; hidden?: true; wide?: true }
export interface Lane { way: StandWay; squares: Point[] }
interface Spot { at: Box; side: Side; door: Point[]; cost: number; block?: Block }
interface Shape { size: Point; face?: Point; block?: Block; side?: Side }

export class Stander {
  yards: { cells: Point[]; by: string[] }[] = []; readonly more = new Map<string, Point[]>();
  static plain = false;
  readonly block = new Map<string, Block>(); readonly fixed = new Set<string>();
  static many = Number(process.env.MANY ?? 14);
  static mode = Number(process.env.MODE ?? 0);
  readonly at = new Map<string, Box>(); readonly lanes: Lane[] = []; readonly undone: StandWay[] = [];
  private readonly plot = new Plot(); private readonly no = new Map<string, number>(); private front = Infinity;
  private readonly by: Map<string, { to: string; way: StandWay }[]>; private readonly kids = new Map<string, string[]>();
  private readonly done = new Set<string>(); private readonly tree = new Set<string>();
  private readonly under = new Map<string, number>(); private readonly room: Map<string, StandRoom>;
  private box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  constructor(readonly rooms: readonly StandRoom[], readonly ways: readonly StandWay[], private readonly chance: () => number, private readonly walled = false) {
    this.room = new Map(rooms.map(r => [r.id, r])); this.by = new Map(rooms.map(r => [r.id, []]));
    for (const [i, r] of rooms.entries()) { this.no.set(r.id, i + 1); }
    for (const way of ways) { this.by.get(way.a)!.push({ to: way.b, way }); this.by.get(way.b)!.push({ to: way.a, way }); }
  }
  stand(): this {
    const pinned = this.rooms.filter(r => r.pinned), roots = pinned.length ? pinned.map(r => r.id) : [this.rooms[0]!.id];
    const parent = new Map<string, StandWay | undefined>(), order: string[] = [];
    const reach = (from: string[]): void => { const line = [...from]; for (const id of from) { parent.set(id, undefined); }
      for (const id of line) { order.push(id); for (const { to, way } of [...this.by.get(id)!].sort((p, q) => +!!p.way.hidden - +!!q.way.hidden)) { if (!parent.has(to) && !way.hidden) { parent.set(to, way); line.push(to); } } } };
    reach(roots);
    for (const r of this.rooms) { if (!parent.has(r.id)) { const by = this.by.get(r.id)!.find(n => parent.has(n.to)); if (by) { const seen = order.length; reach([r.id]); parent.set(r.id, by.way); void seen; } } }
    for (const r of this.rooms) { if (!parent.has(r.id)) { reach([r.id]); } }
    const over = (id: string): string | undefined => { const w = parent.get(id); return w && (w.a === id ? w.b : w.a); };
    for (const id of order) { const o = over(id); if (o !== undefined) { this.kids.set(o, [...this.kids.get(o) ?? [], id]); } }
    const count = (id: string): number => { const n = 1 + (this.kids.get(id) ?? []).reduce((a, k) => a + count(k), 0); this.under.set(id, n); return n; };
    for (const r of this.rooms) { if (over(r.id) === undefined) { count(r.id); } }
    for (const w of parent.values()) { if (w) { this.tree.add(w.id); } }
    for (const b of Stander.plain ? [] : Blocks.of(this.rooms, this.by, parent, order)) { this.block.set(b.first, b); for (const id of b.at.keys()) { this.fixed.add(id); } for (const d of b.doors) { this.tree.add(d.way.id); } }
    for (const r of pinned) { this.put(r.id, r.pinned!); }
    for (const r of this.rooms.filter(r => over(r.id) === undefined)) {
      const block = this.block.get(r.id);
      if (!this.at.size && block) { this.raise(block, [100, 195, ...block.size]); if (this.walled && block.front) { this.front = 195 + block.front; } continue; }
      if (!this.at.has(r.id)) { const [w, h] = this.size(r); this.put(r.id, this.at.size ? this.aside([w, h]) : [100, 100, w, h]); }
    }
    // The ground before the way in is kept clear.
    if (!pinned.length) { const [x, y, w, h] = this.at.get(this.rooms[0]!.id)!; this.plot.lay([x + (w >> 1) - 1, y + h, 3, 8], -1); }
    const stack = this.rooms.filter(r => over(r.id) === undefined).map(r => r.id).reverse();
    while (stack.length) {
      const id = stack.pop()!, own = [...this.kids.get(id) ?? []].sort((p, q) => this.under.get(q)! - this.under.get(p)!);
      if (Stander.mode === 0) { for (const k of own) { this.place(k, id, parent.get(k)!); } stack.push(...own); }
      else if (Stander.mode === 1) { for (const k of own) { this.place(k, id, parent.get(k)!); } stack.push(...own.reverse()); }
      else { if (over(id) !== undefined && !this.at.has(id)) { this.place(id, over(id)!, parent.get(id)!); } stack.push(...own.reverse()); }
    }
    for (const w of this.ways) { if (!this.done.has(w.id)) { this.link(w); } }
    this.grow(); this.flush(); this.grow(); this.pockets();
    return this;
  }
  private aside([w, h]: Point): Box { return [Math.round(this.box[2]) + 6, Math.round((this.box[1] + this.box[3]) / 2 - h / 2), w, h]; }
  size({ id, size: [a, b], per }: StandRoom): Point { const n = this.by.get(id)!.length; return [Math.max(a, per ? Math.ceil(per * n + 1) : 0), b]; }
  private put(id: string, at: Box): void {
    this.at.set(id, at); this.plot.lay(at, this.no.get(id)!);
    const [x, y, w, h] = at, b = this.box; this.box = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + w), Math.max(b[3], y + h)];
  }
  // The nearest and best ground beside the room it is come to from.
  private place(id: string, from: string, way: StandWay): void {
    if (this.at.has(id)) { return; }
    const room = this.room.get(id)!, [a, b] = this.size(room), block = this.block.get(id);
    const sizes: Shape[] = block ? ([0, 1, 2, 3] as const).flatMap(turn => [false, true].flatMap(m => { const t = Blocks.turned(block, turn, m), [x, y, w, h] = t.at.get(id)!; return ([0, 1, 2, 3] as const).filter(side => Blocks.near(t, side)).map((side): Shape => ({ size: t.size, face: side % 2 ? [x, x + w] : [y, y + h], block: t, side })); }))
      : a === b ? [{ size: [a, b] }] : [{ size: [a, b] }, { size: [b, a] }];
    const had = this.wanted(id);
    for (const [gap, strict] of [...[1, 3, 4, 6, 9, 13].map(g => [g, true] as const), ...[1, 3, 5, 8].map(g => [g, false] as const)]) {
      if (!strict && gap === 1 && this.farther(id, from, way, sizes)) { return; }
      // One that others are yet to be joined to on the same side, or by a room with more to come than it has sides, leaves a lane.
      if (block && gap < 4 && this.by.get(from)!.length > 4) { continue; }
      const spots = sizes.flatMap(s => this.spots(room, from, s, gap)).sort((p, q) => p.cost - q.cost);
      const need = Math.min(this.pending(id, id), 4);
      for (const s of spots.slice(0, 60)) {
        this.plot.lay(s.at, this.no.get(id)!); for (const [x, y] of s.door) { this.plot.lay([x, y, 1, 1], -1); }
        const ok = !strict || (s.block ? this.roomy(s.block, s.at) : this.owed(s.at) >= need) && this.leaves(s.at, had);
        this.plot.lay(s.at, 0); for (const [x, y] of s.door) { this.plot.lay([x, y, 1, 1], 0); }
        if (!ok) { continue; }
        if (this.walled && this.room.get(from)!.before && !room.before && this.front === Infinity) { this.front = s.at[1] + s.at[3]; }
        if (s.block) { this.raise(s.block, s.at); } else { this.put(id, s.at); }
        this.lay(way, s.door, s.side, from); for (const k of s.block?.at.keys() ?? [id]) { this.round(k); } this.leafs(s.block); return;
      }
    }
    throw new Error(`There is no ground for ${id} by ${from}`);
  }
  // Whether what is still to come to each room of a block will have ground beside it, where the block is laid.
  private roomy(block: Block, [X, Y]: Box): boolean {
    return [...block.at].every(([id, [x, y, w, h]]) => {
      const more = this.by.get(id)!.filter(({ to, way }) => !this.at.has(to) && !block.at.has(to) && this.tree.has(way.id)).length;
      return !more || this.owed([X + x, Y + y, w, h]) >= more;
    });
  }
  // What nothing more is come to by, set about a block as soon as it stands.
  private leafs(block?: Block): void {
    for (const id of block?.at.keys() ?? []) {
      for (const { to, way } of this.by.get(id)!) { if (!this.at.has(to) && this.by.get(to)!.length === 1) { this.place(to, id, way); } }
    }
  }
  private raise(block: Block, [X, Y]: Box): void {
    for (const [id, [x, y, w, h]] of block.at) { this.put(id, [X + x, Y + y, w, h]); }
    for (const [x, y, w, h] of block.yards ?? []) { this.plot.lay([X + x, Y + y, w, h], -2); }
    for (const { way, at: [x, y], from, more = [] } of block.doors) {
      const d: Point = [X + x, Y + y], own = this.no.get(from)!, [dx, dy] = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as Point[]).find(([p, q]) => this.plot.at(d[0] - p, d[1] - q) === own)!;
      this.lay(way, [d, ...more.map(([p, q]): Point => [X + p, Y + q])], ([[1, 0], [0, 1], [-1, 0], [0, -1]] as Point[]).findIndex(([p, q]) => p === dx && q === dy) as Side, from);
    }
  }
  // The ways round that can be made now that both their rooms stand, before anything is put in between.
  private round(id: string): void {
    for (const { to, way } of this.by.get(id)!) {
      if (!this.at.has(to) || this.done.has(way.id) || this.tree.has(way.id)) { continue; }
      const had = this.undone.length;
      if (!this.link(way, 14)) { this.undone.length = had; }
    }
  }
  private lay(way: StandWay, door: Point[], side: Side, from: string): void {
    for (const [x, y] of door) { this.plot.lay([x, y, 1, 1], -1); }
    const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side] as Point, [fx, fy] = door[0]!, [lx, ly] = door.at(-1)!;
    const line: Point[] = [[fx - dx, fy - dy], ...door, [lx + dx, ly + dy]];
    this.lanes.push({ way, squares: way.a === from ? line : line.reverse() }); this.done.add(way.id);
  }
  private spots(room: StandRoom, from: string, { size: [w, h], face, block, side: only }: Shape, gap: number): Spot[] {
    const [X, Y, W, H] = this.at.get(from)!, out: Spot[] = [], of = this.room.get(from)!, need = this.under.get(room.id)!;
    const own = this.no.get(from)!, others = this.by.get(room.id)!.filter(n => n.to !== from && this.at.has(n.to)).map(n => this.at.get(n.to)!);
    for (const side of [0, 1, 2, 3] as const) {
      const up = side % 2 === 1;
      if (only !== undefined && only !== side) { continue; }
      if (room.run && (up ? w > h : h > w)) { continue; }
      if (of.pinned && of.from !== undefined && side !== of.from) { continue; }
      if (this.walled && this.at.size < 3 && side !== 3) { continue; }
      const least = Math.min(3, up ? w : h, up ? W : H);
      for (let o = (up ? X - w : Y - h) + least; o <= (up ? X + W : Y + H) - least; o++) {
        const at: Box = side === 0 ? [X + W + gap, o, w, h] : side === 1 ? [o, Y + H + gap, w, h] : side === 2 ? [X - gap - w, o, w, h] : [o, Y - gap - h, w, h];
        if (!room.before && at[1] + at[3] > this.front || !this.plot.free(at)) { continue; }
        const [q0, q1] = face ?? (up ? [0, w] : [0, h]), [lo, hi] = [Math.max(up ? X : Y, o + q0), Math.min(up ? X + W : Y + H, o + q1)];
        if (hi - lo < 2) { continue; }
        const m = this.middle(lo, hi, [[room, at], [of, this.at.get(from)!]], up);
        if (m === undefined) { continue; }
        const door = Array.from({ length: gap }, (_, i): Point => side === 0 ? [X + W + i, m] : side === 1 ? [m, Y + H + i] : side === 2 ? [X - 1 - i, m] : [m, Y - 1 - i]);
        if (door.some(([x, y], i) => !this.plot.free([x, y, 1, 1], 0) || (i || gap > 1) && !this.plot.free([x, y, 1, 1], 1, own))) { continue; }
        // No door stands beside another in the same wall.
        if ([door[0]!, door.at(-1)!].some(([x, y]) => [-2, -1, 1, 2].some(k => this.plot.at(x + (up ? k : 0), y + (up ? 0 : k)) === -1))) { continue; }
        if (block?.doors.some(d => { const p = at[0] + d.at[0] - door.at(-1)![0], q = at[1] + d.at[1] - door.at(-1)![1]; return Math.abs(p) + Math.abs(q) < 5; })) { continue; }
        const [l, t, r, f] = this.box, L = Math.min(l, at[0]), T = Math.min(t, at[1]), wide = Math.max(r, at[0] + w) - L, tall = Math.max(f, at[1] + h) - T;
        const near = Math.hypot(at[0] + w / 2 - L - wide / 2, at[1] + h / 2 - T - tall / 2);
        const off = Math.abs(m + 0.5 - (up ? X + W / 2 : Y + H / 2));
        const ahead = need > 4 && !this.plot.free(side === 0 ? [at[0] + w, at[1], 12, h] : side === 1 ? [at[0], at[1] + h, w, 12] : side === 2 ? [at[0] - 12, at[1], 12, h] : [at[0], at[1] - 12, w, 12], 0) ? 40 : 0;
        const apart = others.reduce((sum, [x, y, p, q]) => sum + Math.max(0, x - at[0] - w, at[0] - x - p) + Math.max(0, y - at[1] - h, at[1] - y - q), 0);
        out.push({ at, side, door, ...block && { block }, cost: Math.max(wide, tall) * 1.7 + Math.sqrt(wide * tall) * 0.8 + near * (need < 6 ? 0.35 : -0.25) + gap * 7 + ahead + (room.apse || need > 8 ? off * 1.6 : 0) + apart * 2 + this.chance() * 4 + (room.open && side === 1 && need > 3 ? 4 : 0) + (of.apse && (W > H ? !up : up) ? 30 : 0) });
      }
    }
    return out;
  }
  // The square a door between two is on: in the middle of what they have in common, and of the side of a round one.
  private middle(lo: number, hi: number, of: readonly (readonly [StandRoom, Box])[], up: boolean): number | undefined {
    const round = of.filter(([r]) => r.round).map(([, [x, y, w, h]]) => up ? x + Math.floor(w / 2) : y + Math.floor(h / 2));
    if (round.length) { return new Set(round).size === 1 && round[0]! >= lo && round[0]! < hi ? round[0] : undefined; }
    return Math.floor((lo + hi) / 2 - (hi - lo) % 2 / 2 * 0);
  }
  private pending(id: string, but: string): number {
    return this.by.get(id)!.filter(({ to, way }) => to !== but && !this.done.has(way.id) && (!this.at.has(to) || !this.tree.has(way.id))).length;
  }
  // What ground each room that is owed others has for them; and whether as much is left it by what is laid in a box.
  private wanted(but: string): (readonly [string, number])[] {
    return [...this.at.keys()].map(j => [j, this.pending(j, but)] as const).filter(([, n]) => n).map(([j, n]) => [j, Math.min(n, this.owed(this.at.get(j)!))] as const);
  }
  private leaves(at: Box, had: readonly (readonly [string, number])[]): boolean {
    return had.every(([j, n]) => Stander.apart(at, this.at.get(j)!) > 7 || this.owed(this.at.get(j)!) >= n);
  }
  private static apart([x, y, w, h]: Box, [X, Y, W, H]: Box): number { return Math.max(X - x - w, x - X - W, Y - y - h, y - Y - H); }
  // How many rooms could yet stand against one.
  private owed([X, Y, W, H]: Box): number {
    let n = 0;
    for (let side = 0; side < 4; side++) {
      const up = side % 2 === 1, end = up ? X + W : Y + H;
      for (let t = (up ? X : Y) - 2; t + 5 <= end + 2;) {
        const at: Box = side === 0 ? [X + W + 1, t, 5, 5] : side === 1 ? [t, Y + H + 1, 5, 5] : side === 2 ? [X - 6, t, 5, 5] : [t, Y - 6, 5, 5];
        if (at[1] + at[3] <= this.front && this.plot.free(at)) { n++; t += 6; } else { t++; }
      }
    }
    return n;
  }
  private farther(id: string, from: string, way: StandWay, shapes: readonly Shape[]): boolean {
    const room = this.room.get(id)!, [X, Y, W, H] = this.at.get(from)!, out: { at: Box; cost: number; block?: Block }[] = [], [l, t, r, f] = this.box;
    const far = this.block.has(id) ? 44 : 26, step = this.block.has(id) ? 3 : 2;
    for (const { size: [w, h], block } of shapes) {
      for (let x = X - w - far; x < X + W + far; x += step) { for (let y = Y - h - far; y < Y + H + far; y += step) {
        const at: Box = [x, y, w, h];
        if ((!room.before && y + h > this.front) || !this.plot.free(at, 3)) { continue; }
        const [bx, by, bw, bh] = block ? block.at.get(id)! : [0, 0, w, h];
        out.push({ at, ...block && { block }, cost: Math.hypot(x + bx + bw / 2 - X - W / 2, y + by + bh / 2 - Y - H / 2) + Math.max(Math.max(r, x + w) - Math.min(l, x), Math.max(f, y + h) - Math.min(t, y)) * 1.5 });
      } }
    }
    const had = this.wanted(id);
    for (const { at, block } of out.sort((p, q) => p.cost - q.cost).slice(0, this.block.has(id) ? 120 : Stander.many)) {
      const was = [...this.box] as typeof this.box, lanes = this.lanes.length;
      if (block) {
        this.plot.lay(at, 1); const ok = this.roomy(block, at) && this.leaves(at, had); this.plot.lay(at, 0);
        if (!ok) { continue; }
        this.raise(block, at);
      } else { this.put(id, at); }
      if (this.link(way, 90)) { for (const k of block?.at.keys() ?? [id]) { this.round(k); } this.leafs(block); return true; }
      this.undone.pop(); this.plot.lay(at, 0); this.box = was;
      for (const { way: w } of this.lanes.splice(lanes)) { this.done.delete(w.id); }
      for (const k of block?.at.keys() ?? [id]) { this.at.delete(k); }
    }
    return false;
  }
  // A way round: a door where the two stand together, and a passage through what ground is left where they do not.
  link(way: StandWay, most = Infinity): boolean {
    const [X, Y, W, H] = this.at.get(way.a)!, [x, y, w, h] = this.at.get(way.b)!;
    for (const up of [true, false]) {
      const [lo, hi] = up ? [Math.max(X, x), Math.min(X + W, x + w)] : [Math.max(Y, y), Math.min(Y + H, y + h)];
      const far = up ? (y > Y ? y - Y - H : Y - y - h) : (x > X ? x - X - W : X - x - w);
      if (hi - lo < 2 || far !== 1) { continue; }
      const side: Side = up ? y > Y ? 1 : 3 : x > X ? 0 : 2, m = this.middle(lo, hi, [[this.room.get(way.a)!, this.at.get(way.a)!], [this.room.get(way.b)!, this.at.get(way.b)!]], up);
      const tries = m === undefined ? [] : this.room.get(way.a)!.round || this.room.get(way.b)!.round ? [m] : [m, ...Array.from({ length: hi - lo }, (_, i) => lo + i)];
      for (const k of tries) {
        const d: Point = side === 0 ? [X + W, k] : side === 1 ? [k, Y + H] : side === 2 ? [X - 1, k] : [k, Y - 1];
        const beside: Box = up ? [d[0] - 2, d[1], 5, 1] : [d[0], d[1] - 2, 1, 5];
        if (this.plot.free(beside, 0)) { this.lay(way, [d], side, way.a); return true; }
      }
    }
    const path = this.path(way, most);
    if (!path) { this.undone.push(way); return false; }
    for (const [px, py] of path.slice(1, -1)) { this.plot.lay([px, py, 1, 1], -1); }
    this.lanes.push({ way, squares: path }); this.done.add(way.id);
    return true;
  }
  // The shortest passage with the fewest turns: straight out of the one room, through free ground, straight into the
  // other.
  private path({ a, b }: StandWay, most: number): Point[] | undefined {
    const n = Plot.across, dirs: Point[] = [[1, 0], [0, 1], [-1, 0], [0, -1]], na = this.no.get(a)!, nb = this.no.get(b)!;
    const [l, t, r, f] = this.box, seen = new Map<number, number>(), cost = new Map<number, number>(), heap: [number, number][] = [];
    const push = (c: number, k: number, p: number): void => { if (c >= (cost.get(k) ?? Infinity)) { return; } cost.set(k, c); seen.set(k, p); let i = heap.length; heap.push([c, k]); while (i && heap[(i - 1) >> 1]![0] > c) { heap[i] = heap[(i - 1) >> 1]!; i = (i - 1) >> 1; } heap[i] = [c, k]; };
    const pop = (): [number, number] => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= heap.length) { break; } if (j + 1 < heap.length && heap[j + 1]![0] < heap[j]![0]) { j++; } if (heap[j]![0] >= last[0]) { break; } heap[i] = heap[j]!; i = j; } heap[i] = last; } return top; };
    const clear = (x: number, y: number): boolean => x > l - 6 && y > t - 6 && x < r + 6 && y < f + 6 && y + 1 < this.front && this.plot.free([x, y, 1, 1], 1);
    // The first square out of a room is in its wall, and has nothing on either side of it but wall.
    const wall = (x: number, y: number, d: number, own: number): boolean => { const [dx, dy] = dirs[d]!; return this.plot.at(x, y) === 0 && this.plot.at(x - dx, y - dy) === own && this.plot.at(x - dx + dy, y - dy + dx) === own && this.plot.at(x - dx - dy, y - dy - dx) === own && [1, 2].every(q => this.plot.at(x + dy * q, y + dx * q) === 0 && this.plot.at(x - dy * q, y - dx * q) === 0); };
    const mid = (id: string, x: number, y: number, d: number): boolean => { const q = this.room.get(id)!, [X, Y, W, H] = this.at.get(id)!; return !q.round || (d % 2 ? x === X + Math.floor(W / 2) : y === Y + Math.floor(H / 2)); };
    const [X, Y, W, H] = this.at.get(a)!;
    for (let d = 0; d < 4; d++) { for (let i = 0; i < (d % 2 ? W : H); i++) { const x = d === 0 ? X + W : d === 2 ? X - 1 : X + i, y = d === 1 ? Y + H : d === 3 ? Y - 1 : Y + i; if (wall(x, y, d, na) && mid(a, x, y, d) && y < this.front) { push(1, (y * n + x) * 4 + d, -1); } } }
    while (heap.length) {
      const [c, k] = pop(); if (c > most) { return undefined; } if (c > cost.get(k)!) { continue; }
      const d = k % 4, s = k >> 2, x = s % n, y = (s - x) / n, first = seen.get(k) === -1;
      if (this.plot.at(x + dirs[d]![0], y + dirs[d]![1]) === nb) {
        const [ex, ey] = dirs[d]!;
        if (wall(x, y, (d + 2) % 4, nb) && mid(b, x, y, d)) {
          const back: Point[] = [[x + ex, y + ey]]; let at = k; while (at !== -1) { const q = at >> 2; back.push([q % n, (q - q % n) / n]); at = seen.get(at)!; }
          const [zx, zy] = back.at(-1)!, d0 = [...cost.keys()].length ? 0 : 0; void d0;
          const start = this.start(back, na, [zx, zy]); back.push(start); return back.reverse();
        }
        continue;
      }
      for (const e of first ? [d] : [d, (d + 1) % 4, (d + 3) % 4]) {
        const x2 = x + dirs[e]![0], y2 = y + dirs[e]![1], next = this.plot.at(x2 + dirs[e]![0], y2 + dirs[e]![1]) === nb;
        if (!(clear(x2, y2) || next && e === d && wall(x2, y2, (e + 2) % 4, nb))) { continue; }
        push(c + 1 + (e === d ? 0 : 2.5), (y2 * n + x2) * 4 + e, k);
      }
    }
    return undefined;
  }
  private start(back: Point[], own: number, [x, y]: Point): Point { void back; return ([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as Point[]).find(([p, q]) => this.plot.at(p, q) === own)!; }
  // A room goes out to what stands a little way off, so that the two have one wall and no slit is left between them.
  private grow(): void {
    for (let round = 0; round < 2; round++) { for (const r of this.rooms) {
      if (r.round || r.pinned || r.run || this.fixed.has(r.id)) { continue; }
      for (const side of [3, 0, 2, 1] as const) {
        const [x, y, w, h] = this.at.get(r.id)!, up = side % 2 === 1, no = this.no.get(r.id)!;
        for (let d = 1; d <= 5; d++) {
          const strip: Box = side === 0 ? [x + w, y, d, h] : side === 1 ? [x, y + h, w, d] : side === 2 ? [x - d, y, d, h] : [x, y - d, w, d];
          const past: Box = side === 0 ? [x + w + d + 1, y, 1, h] : side === 1 ? [x, y + h + d + 1, w, 1] : side === 2 ? [x - d - 2, y, 1, h] : [x, y - d - 2, w, 1];
          if (!r.before && strip[1] + strip[3] > this.front || !this.plot.free(strip, 1, no)) { break; }
          let hard = 0; for (let i = 0; i < (up ? w : h); i++) { if (this.plot.at(past[0] + (up ? i : 0), past[1] + (up ? 0 : i)) > 0) { hard++; } }
          if (hard * 2 < (up ? w : h)) { continue; }
          this.plot.lay(strip, no); this.at.set(r.id, side === 0 ? [x, y, w + d, h] : side === 1 ? [x, y, w, h + d] : side === 2 ? [x - d, y, w + d, h] : [x, y - d, w, h + d]); break;
        }
      }
    } }
  }
  // A room goes out as far as the one beside it does, where there is but a little between their walls.
  private flush(): void {
    for (const r of this.rooms) {
      if (r.round || r.run || this.fixed.has(r.id)) { continue; }
      for (const side of [1, 3, 0, 2] as const) {
        const own = this.at.get(r.id)!, [x, y, w, h] = own, no = this.no.get(r.id)!, up = side % 2 === 1;
        const edge = side === 0 ? x + w : side === 1 ? y + h : side === 2 ? -x : -y;
        const to = [...this.at].filter(([id, b]) => id !== r.id && (up ? Math.max(b[0] - x - w, x - b[0] - b[2]) === 1 && b[1] < y + h && y < b[1] + b[3] : Math.max(b[1] - y - h, y - b[1] - b[3]) === 1 && b[0] < x + w && x < b[0] + b[2]))
          .map(([, b]) => (side === 0 ? b[0] + b[2] : side === 1 ? b[1] + b[3] : side === 2 ? -b[0] : -b[1]) - edge).filter(d => d > 0 && d <= 4).sort((p, q) => q - p);
        for (const d of to) {
          const strip: Box = side === 0 ? [x + w, y, d, h] : side === 1 ? [x, y + h, w, d] : side === 2 ? [x - d, y, d, h] : [x, y - d, w, d];
          if (strip[1] + strip[3] > this.front || !this.plot.free(strip, 1, no)) { continue; }
          this.plot.lay(strip, no); this.at.set(r.id, side === 0 ? [x, y, w + d, h] : side === 1 ? [x, y, w, h + d] : side === 2 ? [x - d, y, w + d, h] : [x, y - d, w, h + d]); break;
        }
      }
    }
  }
  // What is shut in among the rooms: a little of it is taken into the room it lies by, and more is a yard.
  private pockets(): void {
    const n = Plot.across, on = this.plot.on, [l, t, r, f] = [this.box[0] - 6, this.box[1] - 6, this.box[2] + 6, this.box[3] + 6];
    for (let s = 0; s < on.length; s++) { if (on[s] === -2) { on[s] = 0; } }
    const out = new Uint8Array(n * n), wide = 2, clear = (x: number, y: number): boolean => this.plot.free([x - wide, y - wide, 2 * wide + 1, 2 * wide + 1], 0);
    const line: Point[] = [[l + 2, t + 2]]; const seen = new Uint8Array(n * n);
    for (const [x, y] of line) {
      for (let j = -wide; j <= wide; j++) { for (let i = -wide; i <= wide; i++) { out[(y + j) * n + x + i] = 1; } }
      for (const [p, q] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const u = x + p!, v = y + q!; if (u < l + 2 || v < t + 2 || u >= r - 2 || v >= f - 2 || seen[v * n + u] || !clear(u, v)) { continue; } seen[v * n + u] = 1; line.push([u, v]); }
    }
    const ids = [...this.no.keys()], open = (x: number, y: number): boolean => !out[y * n + x] && this.plot.free([x, y, 1, 1], 1), done = new Uint8Array(n * n);
    for (let y = t; y < f; y++) { for (let x = l; x < r; x++) {
      if (done[y * n + x] || !open(x, y)) { continue; }
      const cells: Point[] = [[x, y]], by = new Map<string, number>(); done[y * n + x] = 1;
      for (const [cx, cy] of cells) { for (const [p, q] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as Point[]) {
        const beside = this.plot.at(cx + p * 2, cy + q * 2); if (beside > 0) { const id = ids[beside - 1]!; by.set(id, (by.get(id) ?? 0) + 1); }
        const u = cx + p, v = cy + q; if (!done[v * n + u] && open(u, v)) { done[v * n + u] = 1; cells.push([u, v]); } } }
      if (cells.length >= 12 && this.broad(cells)) { this.yards.push({ cells, by: [...by.keys()] }); }
    } }
  }
  private broad(cells: readonly Point[]): boolean {
    const own = new Set(cells.map(([x, y]) => y * Plot.across + x));
    return cells.some(([x, y]) => [0, 1, 2].every(i => [0, 1, 2].every(j => own.has((y + j) * Plot.across + x + i))));
  }
  // How good a stand it is: the ground it takes, its passages, and what it could not do.
  get cost(): number {
    const [l, t, r, f] = this.box, squares = [...this.at.values()].reduce((n, [, , w, h]) => n + w * h, 0);
    return this.undone.length * 1000 + (r - l) * (f - t) / squares * 40 + this.lanes.reduce((n, { squares: s }) => n + (s.length > 3 ? s.length * 1.5 + Math.max(0, s.length - 8) * 6 : 0), 0);
  }
  // Whether a passage goes farther than one would be built to.
  get far(): number { return Math.max(0, ...this.lanes.map(l => l.squares.length)); }
  get frontier(): number { return this.front; }
}
