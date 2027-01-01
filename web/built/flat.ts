import type { Point } from 'kyr-cartographer';

// What is reckoned of outlines on the flat: how they lie, cut by a line, drawn in or out, or taken from one another.
export class Flat {
  // Twice how much floor it is round; less than nothing where it goes round the other way.
  static round(line: readonly Point[]): number {
    return line.reduce((sum, [x, y], i) => {
      const [a, b] = line[(i + 1) % line.length]!;
      return sum + x * b - a * y;
    }, 0);
  }
  static middle(line: readonly Point[]): Point {
    return [0, 1].map(i => line.reduce((sum, p) => sum + p[i]!, 0) / line.length) as [number, number];
  }
  // Its sides with the way out of each, and never one of no length.
  static sides(line: readonly Point[]): { a: Point; b: Point; out: Point; long: number }[] {
    const sign = this.round(line) > 0 ? 1 : -1;
    return line.flatMap((a, i) => {
      const b = line[(i + 1) % line.length]!, [x, y] = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(x, y);
      return long < 1e-4 ? [] : [{ a, b, long, out: [sign * y / long, -sign * x / long] as const }];
    });
  }
  // What of it lies where a way times a place is no less than some number.
  static cut(line: readonly Point[], [x, y]: Point, least: number): Point[] {
    const out: Point[] = [], off = line.map(p => p[0] * x + p[1] * y - least);
    for (const [i, p] of line.entries()) {
      const j = (i + 1) % line.length, [a, b] = [off[i]!, off[j]!], q = line[j]!;
      if (a >= 0) { out.push(p); }
      if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  }
  // Drawn out by so much all round, or in by less than nothing; a sharp corner no further than three times that.
  static grown(line: readonly Point[], by: number): Point[] {
    const sides = this.sides(line);
    return sides.map(({ a, out }, i) => {
      const { out: was } = sides.at(i - 1)!, turn = 1 + was[0] * out[0] + was[1] * out[1];
      const far = by / Math.max(0.33, turn);
      return [a[0] + (was[0] + out[0]) * far, a[1] + (was[1] + out[1]) * far];
    });
  }
  static bulges(line: readonly Point[]): boolean {
    const sides = this.sides(line);
    return sides.every(({ out }, i) => {
      const { a, b } = sides[(i + 1) % sides.length]!;
      return (b[0] - a[0]) * out[0] + (b[1] - a[1]) * out[1] < 1e-3;
    });
  }
  // All that is in some one of the first and in none of the second, in pieces of four corners or three, none of them
  // turned inward.
  static pieces(of: readonly (readonly Point[])[], without: readonly (readonly Point[])[] = []): Point[][] {
    const edges = [...of, ...without]
      .flatMap((line, n) => line.map((a, i) => ({ n, a, b: line[(i + 1) % line.length]! })))
      .filter(({ a, b }) => a[1] !== b[1]).map(e => (e.a[1] < e.b[1] ? e : { n: e.n, a: e.b, b: e.a }));
    const rows = [...new Set([...edges.flatMap(({ a, b }) => [a[1], b[1]]), ...this.crossed(edges)])]
      .sort((a, b) => a - b);
    const out: Point[][] = [];
    for (let i = 1; i < rows.length; i++) {
      const [top, foot] = [rows[i - 1]!, rows[i]!], mid = (top + foot) / 2;
      if (foot - top < 1e-6) { continue; }
      const there = edges.filter(({ a, b }) => a[1] < mid && b[1] > mid)
        .map(e => ({ n: e.n, top: this.at(e, top), mid: this.at(e, mid), foot: this.at(e, foot) }))
        .sort((a, b) => a.mid - b.mid);
      const in_ = new Set<number>();
      for (const [k, e] of there.entries()) {
        if (!in_.delete(e.n)) { in_.add(e.n); }
        const next = there[k + 1], on = [...in_];
        if (!next || !on.some(n => n < of.length) || on.some(n => n >= of.length)) { continue; }
        out.push([[e.top, top], [next.top, top], [next.foot, foot], [e.foot, foot]]);
      }
    }
    return out;
  }
  private static at({ a, b }: { a: Point; b: Point }, y: number): number {
    return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
  }
  private static crossed(edges: readonly { a: Point; b: Point }[]): number[] {
    const out: number[] = [];
    for (const [i, e] of edges.entries()) {
      for (const f of edges.slice(i + 1)) {
        const top = Math.max(e.a[1], f.a[1]), foot = Math.min(e.b[1], f.b[1]);
        if (foot - top < 1e-6) { continue; }
        const was = this.at(e, top) - this.at(f, top), is = this.at(e, foot) - this.at(f, foot);
        if (was * is < 0) { out.push(top + (foot - top) * was / (was - is)); }
      }
    }
    return out;
  }
  // A line made so wide, its corners mitred, its first point at nothing along it: a piece to each part of it, with how
  // far along each corner is and how far across.
  static strip(line: readonly Point[], wide: number): { at: Point[]; on: [number, number][] }[] {
    const way = line.map((p, i) => {
      const [a, b] = [line[i - 1] ?? p, line[i + 1] ?? p], ins = this.unit(a, p), outs = this.unit(p, b);
      const [u, v] = [ins ?? outs!, outs ?? ins!], n = [-(u[1] + v[1]), u[0] + v[0]] as const;
      const far = Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]);
      return [n[0] / far * wide / 2, n[1] / far * wide / 2] as const;
    });
    let gone = 0;
    return line.slice(1).map((b, i) => {
      const a = line[i]!, [u, v] = [way[i]!, way[i + 1]!], long = Math.hypot(b[0] - a[0], b[1] - a[1]), from = gone;
      gone += long;
      return { at: [[a[0] + u[0], a[1] + u[1]], [b[0] + v[0], b[1] + v[1]], [b[0] - v[0], b[1] - v[1]],
        [a[0] - u[0], a[1] - u[1]]], on: [[from, 0], [gone, 0], [gone, wide], [from, wide]] };
    });
  }
  private static unit(a: Point, b: Point): Point | undefined {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return long < 1e-6 ? undefined : [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  }
}
