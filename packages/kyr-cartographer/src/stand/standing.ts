import { Ground } from '../ground';
import type { Box, Point, Side } from '../plan-types';
import { Plot } from './plot';
import type { StandGraph } from './stand-graph';
import type { Block, Lane, StandWay } from './stand-types';

// A place half stood up: what stands and where, the ways made between, and what ground there is for the rest.
export class Standing {
  readonly plot = new Plot();
  readonly at = new Map<string, Box>();
  readonly lanes: Lane[] = [];
  readonly undone: StandWay[] = [];
  // The left, the top, the right and the foot of all that stands.
  box: readonly [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  // The ground that has a wall about it.
  readonly walled: Box[] = [];
  // How far down the page anything may come.
  front = Infinity;
  // Whether what is well to one side of the way in may come farther, as it must where there is no other ground.
  forward = false;
  private readonly number: ReadonlyMap<string, number>;
  private readonly done = new Set<string>();
  constructor(readonly graph: StandGraph, readonly blocks: ReadonlyMap<string, Block>) {
    this.number = new Map(graph.rooms.map((r, i) => [r.id, i + 1]));
  }
  // The number a room's squares have, and the room of a number.
  no(id: string): number { return this.number.get(id)!; }
  of(no: number): string | undefined { return this.graph.rooms[no - 1]?.id; }
  made(way: StandWay): boolean { return this.done.has(way.id); }
  put(id: string, at: Box): void {
    this.at.set(id, at); this.plot.lay(at, this.no(id));
    const [x, y, w, h] = at, [l, t, r, f] = this.box;
    this.box = [Math.min(l, x), Math.min(t, y), Math.max(r, x + w), Math.max(f, y + h)];
  }
  // A way through walls and nothing else, out of a room on a side: the squares of wall it goes through.
  lay(way: StandWay, door: readonly Point[], { side, from }: { side: Side; from: string }): void {
    const [dx, dy] = [Ground.dx[side], Ground.dy[side]], [fx, fy] = door[0]!, [lx, ly] = door.at(-1)!;
    const line: Point[] = [[fx - dx, fy - dy], ...door, [lx + dx, ly + dy]];
    this.pass(way, way.a === from ? line : line.reverse());
  }
  // A way over some squares, the first and the last of them in its rooms.
  pass(way: StandWay, squares: readonly Point[]): void {
    for (const [x, y] of squares.slice(1, -1)) { this.plot.lay([x, y, 1, 1], Plot.way); }
    this.lanes.push({ way, squares }); this.done.add(way.id);
  }
  raise(block: Block, [X, Y]: Point | Box): void {
    for (const [id, [x, y, w, h]] of block.at) { this.put(id, [X + x, Y + y, w, h]); }
    for (const [x, y, w, h] of block.yards ?? []) { this.plot.lay([X + x, Y + y, w, h], Plot.yard); }
    for (const [x, y, w, h] of block.walled ?? []) { this.walled.push([X + x, Y + y, w, h]); }
    for (const { way, at: [x, y], from, more = [] } of block.doors) {
      const own = this.no(from), 
        side = Ground.sides.find(d => this.plot.at(X + x - Ground.dx[d], Y + y - Ground.dy[d]) === own)!;
      this.lay(way, [[X + x, Y + y], ...more.map(([p, q]): Point => [X + p, Y + q])], { side, from });
    }
  }
  // What has been stood up in a box since there were so many ways, taken away again.
  clear(at: Box, ids: Iterable<string>, was: { lanes: number; box: Standing['box'] }): void {
    this.plot.lay(at, 0); this.box = was.box;
    for (const { way, squares } of this.lanes.splice(was.lanes)) {
      this.done.delete(way.id);
      for (const [x, y] of squares.slice(1, -1)) { this.plot.lay([x, y, 1, 1], 0); }
    }
    for (const id of ids) { this.at.delete(id); }
  }
  // Whether a box keeps behind the front of what is come in by.
  behind([x, y, w, h]: Box): boolean {
    if (y + h <= this.front) { return true; }
    const [X, , W] = this.at.get(this.graph.root)!;
    return this.forward && (x + w < X - 5 || x > X + W + 5);
  }
  // How many ways out of a room are still to be made, but for that to one other.
  private pending(id: string, but: string): number {
    return this.graph.near(id).filter(({ to, way }) => to !== but && !this.made(way)
      && (!this.at.has(to) || !this.graph.first.has(way.id))).length;
  }
  // How many rooms could yet stand against one.
  owed([X, Y, W, H]: Box): number {
    let n = 0;
    for (const side of Ground.sides) {
      const up = side % 2 === 1, end = (up ? X + W : Y + H) + 2;
      for (let t = (up ? X : Y) - 2; t + 5 <= end;) {
        const at: Box = side === 0 ? [X + W + 1, t, 5, 5] : side === 1 ? [t, Y + H + 1, 5, 5]
          : side === 2 ? [X - 6, t, 5, 5] : [t, Y - 6, 5, 5];
        if (this.behind(at) && this.plot.free(at)) { n++; t += 6; } else { t++; }
      }
    }
    return n;
  }
  // What ground each room that is owed others has for them, before one more is stood up.
  wanted(but: string): (readonly [string, number])[] {
    return [...this.at.keys()].map(id => [id, this.pending(id, but)] as const).filter(([, n]) => n)
      .map(([id, n]) => [id, Math.min(n, this.owed(this.at.get(id)!))] as const);
  }
  // Whether a room, or a block, may stand in a box: that what is owed others still has the ground for them, and so has
  // it. The ground is taken while that is asked, and the squares of its door with it.
  room(id: string, at: Box, { door = [], had, block }: { door?: readonly Point[]; had: ReturnType<Standing['wanted']>;
    block?: Block }): boolean {
    const { plot } = this;
    plot.lay(at, this.no(id));
    for (const [x, y] of door) { plot.lay([x, y, 1, 1], Plot.way); }
    const holds = (block ? this.about(block, at) : this.owed(at) >= Math.min(this.pending(id, id), 4))
      && had.every(([k, n]) => Plot.apart(at, this.at.get(k)!) > 7 || this.owed(this.at.get(k)!) >= n);
    plot.lay(at, 0);
    for (const [x, y] of door) { plot.lay([x, y, 1, 1], 0); }
    return holds;
  }
  // Whether each room of a block has ground outside it for what is still to come to it.
  private about(block: Block, [X, Y]: Box): boolean {
    return [...block.at].every(([id, [x, y, w, h]]) => {
      const more = this.graph.near(id).filter(({ to, way }) => !this.at.has(to) && !block.at.has(to)
        && this.graph.first.has(way.id)).length;
      return !more || this.owed([X + x, Y + y, w, h]) >= more;
    });
  }
}
