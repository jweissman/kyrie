import type { Point } from 'kyr-cartographer';

export type Rect = readonly [x: number, y: number, w: number, h: number];
type Loop = Point[];

// A piece of ground in whole squares, as a town on a grid is made of: put together from oblongs, and told by the lines
// about it, which turn only square.
export class Squares {
  private readonly on: Uint8Array;
  constructor(private readonly size: Point, rects: readonly Rect[] = []) {
    this.on = new Uint8Array(size[0] * size[1]);
    for (const rect of rects) { this.fill(rect, 1); }
  }
  private fill([x, y, w, h]: Rect, as: 0 | 1): void {
    for (let j = y; j < y + h; j++) { this.on.fill(as, j * this.size[0] + x, j * this.size[0] + x + w); }
  }
  less(rects: readonly Rect[]): this { for (const rect of rects) { this.fill(rect, 0); } return this; }
  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.size[0] && y < this.size[1] && this.on[y * this.size[0] + x] === 1;
  }
  // As oblongs, each as wide as it goes and then as far down as that goes, so that there are few of them.
  rects(): Rect[] {
    const left = new Squares(this.size, []), out: Rect[] = [], [wide, tall] = this.size;
    left.on.set(this.on);
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        if (!left.has(x, y)) { continue; }
        let [w, h] = [1, 1];
        while (left.has(x + w, y)) { w++; }
        while (Array.from({ length: w }, (_, i) => left.has(x + i, y + h)).every(Boolean)) { h++; }
        left.fill([x, y, w, h], 0);
        out.push([x, y, w, h]);
      }
    }
    return out;
  }
  // Each piece of it that hangs together by a side, apart.
  pieces(): Squares[] {
    const [wide] = this.size, left = Uint8Array.from(this.on), out: Squares[] = [];
    for (let s = left.indexOf(1); s >= 0; s = left.indexOf(1, s)) {
      const piece = new Squares(this.size), open = [s];
      left[s] = 0;
      for (const at of open) {
        piece.on[at] = 1;
        for (const [n, ok] of [[at - 1, at % wide > 0], [at + 1, at % wide < wide - 1], [at - wide, true], [at + wide,
          true]] as const) {
          if (ok && left[n]) { left[n] = 0; open.push(n); }
        }
      }
      out.push(piece);
    }
    return out;
  }
  // The line about it, and those about what is not of it within that: clockwise the one, and the others too.
  lines(): { outline: Loop; within: Loop[] } {
    const next = new Map<string, Point[]>(), [wide, tall] = this.size;
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        if (!this.has(x, y)) { continue; }
        for (const [a, b, out] of [[[x, y], [x + 1, y], [x, y - 1]], [[x + 1, y], [x + 1, y + 1], [x + 1, y]],
          [[x + 1, y + 1], [x, y + 1], [x, y + 1]], [[x, y + 1], [x, y], [x - 1, y]]] as const) {
          if (!this.has(...out)) { next.set(String(a), [...next.get(String(a)) ?? [], b]); }
        }
      }
    }
    const loops: Loop[] = [];
    while (next.size) { loops.push(Squares.loop(next)); }
    const sorted = loops.sort((a, b) => Squares.area(b) - Squares.area(a));
    return { outline: sorted[0]!, within: sorted.slice(1).map(l => l.reverse()) };
  }
  private static area(of: Loop): number {
    return of.reduce((sum, [x, y], i) => { const [u, v] = of[(i + 1) % of.length]!; return sum + x * v - u * y; }, 0);
  }
  // Round one line, from any corner of it, with the squares on the right; where two meet at a point, the nearer way.
  private static loop(next: Map<string, Point[]>): Loop {
    const [first] = next.keys(), start = first!.split(',').map(Number) as [number, number], out: Loop = [];
    let at: Point = start, way: Point = [0, 0];
    do {
      const all = next.get(String(at))!;
      const turn = all.length < 2 ? 0 : all.findIndex(([x, y]) => x - at[0] === -way[1] && y - at[1] === way[0]);
      const [to] = all.splice(Math.max(0, turn), 1) as [Point];
      if (!all.length) { next.delete(String(at)); }
      const on: Point = [to[0] - at[0], to[1] - at[1]];
      if (on[0] !== way[0] || on[1] !== way[1]) { out.push(at); }
      [at, way] = [to, on];
    } while (at[0] !== start[0] || at[1] !== start[1]);
    // The corner that it was begun at may have been none.
    const [a, b, z] = [out[0]!, out[1]!, out.at(-1)!];
    return (a[0] === b[0] && a[0] === z[0]) || (a[1] === b[1] && a[1] === z[1]) ? out.slice(1) : out;
  }
}
