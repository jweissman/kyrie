import type { Point } from './plan-types';

// The line about what is covered of a small picture, in points of it.
export class Outline {
  // One line about all of it: its own edge, or, where it is in several pieces, the tightest line that has them all in it.
  // near: how far from the true edge the line may be.
  static of(on: Uint8Array, wide: number, near: number): Point[] {
    const loops = this.loops(on, wide), sizes = loops.map(loop => this.size(loop));
    const most = Math.max(...sizes), all = on.reduce((n, v) => n + v, 0);
    if (!loops.length) { return []; }
    return most >= all * 0.8 ? this.fewer(loops[sizes.indexOf(most)]!, near) : this.fewer(this.about(loops.flat()), near);
  }
  // Every edge between a point that is covered and one that is not, followed round with what is covered on the right.
  private static loops(on: Uint8Array, wide: number): Point[][] {
    const across = wide + 1, tall = on.length / wide, next = new Map<number, number[]>(), out: Point[][] = [];
    const is = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < wide && y < tall && on[y * wide + x] === 1;
    const edge = (from: number, to: number): void => { next.set(from, [...next.get(from) ?? [], to]); };
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        if (!is(x, y)) { continue; }
        const s = y * across + x;
        if (!is(x, y - 1)) { edge(s, s + 1); }
        if (!is(x + 1, y)) { edge(s + 1, s + across + 1); }
        if (!is(x, y + 1)) { edge(s + across + 1, s + across); }
        if (!is(x - 1, y)) { edge(s + across, s); }
      }
    }
    for (const [from] of next) {
      const loop: Point[] = [];
      for (let at = from; next.get(at)?.length;) {
        loop.push([at % across, Math.floor(at / across)]);
        at = next.get(at)!.pop()!;
      }
      if (loop.length) { out.push(loop); }
    }
    return out;
  }
  // How much a line goes round; less than nothing where it is about a gap.
  private static size(line: readonly Point[]): number {
    return line.reduce((sum, [x, y], i) => {
      const [u, v] = line[(i + 1) % line.length]!;
      return sum + (x * v - u * y) / 2;
    }, 0);
  }
  // The tightest line about some points that nowhere bends in.
  private static about(points: readonly Point[]): Point[] {
    const all = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = (some: readonly Point[]): Point[] => {
      const line: Point[] = [];
      for (const p of some) {
        while (line.length > 1 && this.turn(line.at(-2)!, line.at(-1)!, p) <= 0) { line.pop(); }
        line.push(p);
      }
      return line.slice(0, -1);
    };
    return [...half(all), ...half(all.reverse())];
  }
  private static turn([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): number {
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  }
  // The same line with no more points than it needs. It is cut at two that are far apart, and each half made plain.
  private static fewer(line: readonly Point[], near: number): Point[] {
    const far = line.reduce((best, p, i) => this.apart(p, line[0]!) > this.apart(line[best]!, line[0]!) ? i : best, 0);
    return [...this.plain(line.slice(0, far + 1), near).slice(0, -1),
      ...this.plain([...line.slice(far), line[0]!], near).slice(0, -1)];
  }
  private static apart(a: Point, b: Point): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  private static plain(line: readonly Point[], near: number): Point[] {
    const [a, b] = [line[0]!, line.at(-1)!], long = this.apart(a, b) || 1;
    let [most, at] = [0, 0];
    for (let i = 1; i < line.length - 1; i++) {
      const off = Math.abs(this.turn(a, b, line[i]!)) / long;
      if (off > most) { most = off; at = i; }
    }
    return most <= near ? [a, b] : [...this.plain(line.slice(0, at + 1), near).slice(0, -1), ...this.plain(line.slice(at), near)];
  }
}
