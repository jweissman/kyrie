import { Ground } from '../ground';
import type { Point, Side } from '../plan-types';
import { WayHeap } from '../way-heap';
import { Plot } from './plot';
import type { StandWay } from './stand-types';
import type { Standing } from './standing';

// A passage from one room to another: straight out of the one, through what ground is free with the fewest turns, and
// straight into the other. A state is a square and the side it is gone to by.
export class Passages {
  private static readonly turn = 2.5;
  private readonly cost = new Map<number, number>();
  private readonly from = new Map<number, number>();
  private readonly heap = new WayHeap();
  private constructor(private readonly standing: Standing, private readonly way: StandWay) {}
  // Its squares, the first and the last of them in its rooms; none, where there is no way or only a longer one.
  static between(standing: Standing, way: StandWay, most: number): Point[] | undefined {
    return new Passages(standing, way).found(most);
  }
  private found(most: number): Point[] | undefined {
    const { heap, cost, way: { a, b }, standing } = this, to = standing.no(b), [X, Y, W, H] = standing.at.get(a)!;
    for (const d of Ground.sides) {
      for (let i = 0; i < (d % 2 ? W : H); i++) {
        const [x, y] = d === 0 ? [X + W, Y + i] : d === 1 ? [X + i, Y + H] : d === 2 ? [X - 1, Y + i] : [X + i, Y - 1];
        if (standing.behind([x!, y!, 1, 1]) && this.wall([x!, y!], d, a)) { this.push([x!, y!], d, [1, -1]); }
      }
    }
    while (heap.size) {
      const state = heap.pop(), c = cost.get(state)!, d = state % 4 as Side, [x, y] = this.at(state);
      if (c > most) { return undefined; }
      if (standing.plot.at(x + Ground.dx[d], y + Ground.dy[d]) === to) {
        if (this.wall([x, y], Ground.back(d), b)) { return this.back(state, d); }
        continue;
      }
      this.on(state, [x, y], c);
    }
    return undefined;
  }
  private at(state: number): Point { const s = state >> 2, x = s % Plot.across; return [x, (s - x) / Plot.across]; }
  private push([x, y]: Point, d: Side, [c, from]: readonly [number, number]): void {
    const state = (y * Plot.across + x) * 4 + d;
    if (c >= (this.cost.get(state) ?? Infinity)) { return; }
    this.cost.set(state, c); this.from.set(state, from); this.heap.push(state, c);
  }
  // The squares that may be gone on to: straight on out of a wall, and then any way but back.
  private on(state: number, [x, y]: Point, c: number): void {
    const d = state % 4 as Side, { plot } = this.standing, to = this.standing.no(this.way.b);
    for (const e of this.from.get(state) === -1 ? [d] : [d, (d + 1) % 4 as Side, (d + 3) % 4 as Side]) {
      const next: Point = [x + Ground.dx[e], y + Ground.dy[e]];
      const last = e === d && plot.at(next[0] + Ground.dx[e], next[1] + Ground.dy[e]) === to;
      if (this.clear(next) || (last && this.wall(next, Ground.back(e), this.way.b))) {
        this.push(next, e, [c + 1 + (e === d ? 0 : Passages.turn), state]);
      }
    }
  }
  private clear([x, y]: Point): boolean {
    const { plot, box: [l, t, r, f] } = this.standing;
    return x > l - 6 && y > t - 6 && x < r + 6 && y < f + 6
      && this.standing.behind([x, y, 1, 2]) && plot.free([x, y, 1, 1], 1);
  }
  // Whether a square is in the wall of a room on a side of it, with nothing on either hand but wall.
  private wall([x, y]: Point, side: Side, id: string): boolean {
    const { plot, graph, at } = this.standing, own = this.standing.no(id);
    const [dx, dy] = [Ground.dx[side], Ground.dy[side]];
    const [X, Y, W, H] = at.get(id)!;
    const middle = side % 2 ? x === X + Math.floor(W / 2) : y === Y + Math.floor(H / 2);
    if (graph.room.get(id)!.round && !middle) { return false; }
    return plot.at(x, y) === 0 && [-1, 0, 1].every(k => plot.at(x - dx + dy * k, y - dy + dx * k) === own)
      && [-2, -1, 1, 2].every(k => plot.at(x + dy * k, y + dx * k) === 0);
  }
  private back(state: number, side: Side): Point[] {
    const [x, y] = this.at(state), line: Point[] = [[x + Ground.dx[side], y + Ground.dy[side]]];
    let first = state;
    for (let s = state; s !== -1; s = this.from.get(s)!) { line.push(this.at(s)); first = s; }
    const [u, v] = this.at(first), d = first % 4;
    line.push([u - Ground.dx[d]!, v - Ground.dy[d]!]);
    return line.reverse();
  }
}
