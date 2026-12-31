import type { Box, Point } from '../plan-types';

// The lines rooms and yards are told by.
export class StoodLines {
  static box([x, y, w, h]: Box): Point[] { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  // A line of so many sides about a point, the first corner of it turned so far.
  static round([x, y]: Point, [across, down]: Point, sides: number, turn = 0): Point[] {
    return Array.from({ length: sides }, (_, i) => {
      const a = turn + i * 2 * Math.PI / sides;
      return [this.near(x + across * Math.cos(a)), this.near(y + down * Math.sin(a))];
    });
  }
  // To the hundredth of a square, as records are kept.
  static near(n: number): number { return Math.round(n * 100) / 100; }
  // The line about some squares that hang together.
  static about(squares: readonly Point[]): Point[] {
    const own = new Set(squares.map(p => p.join())), next = new Map<string, Point[]>();
    for (const [x, y] of squares) {
      const sides: [boolean, Point, Point][] = [[own.has(`${x},${y - 1}`), [x, y], [x + 1, y]],
        [own.has(`${x + 1},${y}`), [x + 1, y], [x + 1, y + 1]], [own.has(`${x},${y + 1}`), [x + 1, y + 1], [x, y + 1]],
        [own.has(`${x - 1},${y}`), [x, y + 1], [x, y]]];
      for (const [shut, a, b] of sides) { if (!shut) { next.set(a.join(), [...next.get(a.join()) ?? [], b]); } }
    }
    const first = squares.reduce((a, b) => b[1] < a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a);
    const out: Point[] = [first];
    let at: Point = [first[0] + 1, first[1]], [dx, dy] = [1, 0];
    while (at[0] !== first[0] || at[1] !== first[1]) {
      const ways = next.get(at.join())!, [x, y] = at;
      // Where two corners touch, the line keeps to the squares it is about.
      const to = ways.find(([u, v]) => (u - x) * dy - (v - y) * dx < 0) ?? ways[0]!, [ex, ey] = [to[0] - x, to[1] - y];
      if (ex !== dx || ey !== dy) { out.push(at); }
      [dx, dy] = [ex, ey]; at = to;
    }
    return out;
  }
  // So much of a line as is within a box.
  static within(line: readonly Point[], [x, y, w, h]: Box): Point[] {
    let out: Point[] = [...line];
    for (const [i, at, over] of [[0, x, 1], [0, x + w, -1], [1, y, 1], [1, y + h, -1]] as const) {
      const from = out;
      out = [];
      for (const [k, p] of from.entries()) {
        const q = from[(k + 1) % from.length]!, a = (p[i] - at) * over, b = (q[i] - at) * over;
        if (a >= 0) { out.push(p); }
        const t = a / (a - b);
        if (a * b < 0) { out.push([this.near(p[0] + (q[0] - p[0]) * t), this.near(p[1] + (q[1] - p[1]) * t)]); }
      }
    }
    return out;
  }
}
