import type { Point } from './effect-types';

// An outline made into triangles, for the graphics card, which fills nothing else: an ear is cut off it, a corner that
// no other lies within, until there is no more of it (OR-14180). By plain values, once for each outline.
export class Triangles {
  static of(outline: readonly Point[]): Point[] {
    const left = outline.filter((p, i) => {
      const [, , next] = Triangles.about(outline, i);
      return p[0] !== next[0] || p[1] !== next[1];
    });
    const round = Math.sign(left.reduce((n, p, i) => n + Triangles.turn([0, 0], p, left[(i + 1) % left.length]!), 0));
    const out: Point[] = [];
    while (left.length > 2) {
      const i = Math.max(0, left.findIndex((_, k) => Triangles.ear(left, k, round)));
      const [a, b, c] = Triangles.about(left, i);
      if (Triangles.turn(a, b, c) !== 0) { out.push(a, b, c); }
      left.splice(i, 1);
    }
    return out;
  }
  private static about(all: readonly Point[], i: number): readonly [Point, Point, Point] {
    return [all[(i + all.length - 1) % all.length]!, all[i]!, all[(i + 1) % all.length]!];
  }
  private static ear(all: readonly Point[], i: number, round: number): boolean {
    const [a, b, c] = Triangles.about(all, i), { turn } = Triangles;
    return turn(a, b, c) * round > 0 && !all.some(p => p !== a && p !== b && p !== c
      && turn(a, b, p) * round > 0 && turn(b, c, p) * round > 0 && turn(c, a, p) * round > 0);
  }
  // Which way one turns at b on the way from a to c, and twice how much is between them.
  private static turn(a: Point, b: Point, c: Point): number {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }
}
