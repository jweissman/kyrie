import type { Point } from 'kyr-cartographer';

// One that others can come to lie with.
interface Lies { at: Point }

// Which piece of gold another would come to lie with, as the nearest that lies close by on the same floor (HallSparks):
// found by squares of the floor, since there are thousands late in a run.
export class SparkHeaps<T extends Lies> {
  // How near two pieces are that become one, in squares.
  private static readonly near = 1.5;
  private readonly all = new Map<string, T[]>();
  // How high a place is, on ground of several heights: nothing lies with what is over an edge.
  high?: ((at: Point) => number) | undefined;
  private static square([x, y]: Point): readonly [number, number] {
    return [Math.floor(x / SparkHeaps.near), Math.floor(y / SparkHeaps.near)];
  }
  clear(): void { this.all.clear(); }
  adds(one: T): void {
    const key = SparkHeaps.square(one.at).join(), had = this.all.get(key);
    if (had) { had.push(one); } else { this.all.set(key, [one]); }
  }
  takes(one: T): void {
    const key = SparkHeaps.square(one.at).join(), left = this.all.get(key)?.filter(o => o !== one) ?? [];
    if (left.length) { this.all.set(key, left); } else { this.all.delete(key); }
  }
  by(at: Point): T | undefined {
    const [i, j] = SparkHeaps.square(at);
    let best: T | undefined, least = SparkHeaps.near;
    for (let n = 0; n < 9; n++) {
      for (const one of this.all.get(`${i - 1 + n % 3},${j - 1 + Math.floor(n / 3)}`) ?? []) {
        const far = Math.hypot(one.at[0] - at[0], one.at[1] - at[1]);
        if (far < least && this.level(one.at, at)) { [best, least] = [one, far]; }
      }
    }
    return best;
  }
  private level(a: Point, b: Point): boolean { return !this.high || Math.abs(this.high(a) - this.high(b)) < 0.5; }
}
