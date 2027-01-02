type Point = readonly [number, number];

// The fixed path by which a place is measured (place-walks.ts): out of every square that can be come to on foot, so
// many stops that lie as far from each other as they can, so that no part of it is left out; the same ones each time.
export class PlacePath {
  // Every square that can be come to from the one where one comes in, its middle being open floor.
  static squares([x, y]: Point, open: (at: Point) => boolean): Point[] {
    const first = [Math.floor(x), Math.floor(y)] as const, met = new Set([first.join()]), all: Point[] = [first];
    for (let i = 0; i < all.length; i++) {
      const [a, b] = all[i]!;
      for (const next of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]] as const) {
        const name = next.join();
        if (met.has(name)) { continue; }
        met.add(name);
        if (open([next[0] + 0.5, next[1] + 0.5])) { all.push(next); }
      }
    }
    return all.map(([a, b]) => [a + 0.5, b + 0.5]);
  }
  static stops(squares: readonly Point[], many: number): Point[] {
    const far = squares.map(() => Infinity), out: Point[] = [];
    for (let at = 0; out.length < Math.min(many, squares.length);) {
      const stop = squares[at]!;
      out.push(stop);
      for (const [i, [x, y]] of squares.entries()) { far[i] = Math.min(far[i]!, Math.hypot(x - stop[0], y - stop[1])); }
      at = far.reduce((best, n, i) => n > far[best]! ? i : best, 0);
    }
    return out;
  }
}
