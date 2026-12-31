import type { Chance } from './chance';
import { Ground } from './ground';
import type { Box, Point, RoomShape, Side } from './plan-types';

// The line of a room's wall, by its shape: straight where it was built so and curved where it was not. The squares of
// its floor are those whose middles lie within the line.
export class RoomShapes {
  // About what a shape can be made of: a smaller room is square.
  static readonly least: Record<RoomShape, number> = { square: 1, cut: 4, round: 4, cross: 5, apse: 4, ell: 5,
    cave: 3 };
  static fits(shape: RoomShape, w: number, h: number): boolean { return Math.min(w, h) >= this.least[shape]; }
  static line(shape: RoomShape, at: Box, { chance, head }: { chance: Chance; head: Side }): Point[] {
    const [x, y, w, h] = at;
    return this.within(shape, [w, h], chance, head).map(([a, b]) => [this.near(x + a), this.near(y + b)] as const);
  }
  private static near(n: number): number { return Math.round(n * 100) / 100; }
  private static within(shape: RoomShape, [w, h]: Point, chance: Chance, head: Side): Point[] {
    if (shape === 'cut') { return this.corners(w, h, 1.5); }
    if (shape === 'round') { return this.ring(w, h, 36, () => 1); }
    if (shape === 'cross') { return this.cross(w, h); }
    if (shape === 'apse') { return this.apse(w, h, head); }
    if (shape === 'ell') { return this.ell(w, h, chance); }
    return shape === 'cave' ? this.cave(w, h, chance) : [[0, 0], [w, 0], [w, h], [0, h]];
  }
  private static corners(w: number, h: number, c: number): Point[] {
    return [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]];
  }
  private static ring(w: number, h: number, points: number, far: (turn: number) => number): Point[] {
    return Array.from({ length: points }, (_, i): Point => {
      const turn = i / points * 2 * Math.PI, r = far(turn);
      return [w / 2 + w / 2 * r * Math.cos(turn), h / 2 + h / 2 * r * Math.sin(turn)];
    });
  }
  // Four arms, each as wide as leaves a square or more at every corner.
  private static cross(w: number, h: number): Point[] {
    const a = Math.max(1, Math.round(w * 0.24)), b = Math.max(1, Math.round(h * 0.24));
    return [[a, 0], [w - a, 0], [w - a, b], [w, b], [w, h - b], [w - a, h - b], [w - a, h], [a, h], [a, h - b],
      [0, h - b], [0, b], [a, b]];
  }
  // Rounded at its head, and square at its foot.
  private static apse(w: number, h: number, head: Side): Point[] {
    const upright = head % 2 === 1, across = upright ? w : h, long = upright ? h : w;
    const deep = Math.min(across / 2, long - 2);
    const bow = Array.from({ length: 15 }, (_, i): Point => {
      const turn = Math.PI * (1 + i / 14);
      return [across / 2 + across / 2 * Math.cos(turn), deep + deep * Math.sin(turn)];
    });
    const drawn: Point[] = [...bow, [across, long], [0, long]];
    return drawn.map(([u, v]): Point => head === 3 ? [u, v] : head === 1 ? [w - u, h - v] : head === 2 ? [v, h - u]
      : [w - v, u]);
  }
  // With a corner left in the rock.
  private static ell(w: number, h: number, chance: Chance): Point[] {
    const a = Math.floor(w * 0.45), b = Math.floor(h * 0.45), corner = chance.whole('corner', 0, 3);
    const drawn: Point[] = [[a, 0], [w, 0], [w, h], [0, h], [0, b], [a, b]];
    return drawn.map(([x, y]): Point => [corner % 2 ? w - x : x, corner > 1 ? h - y : y]);
  }
  // Water's work: in and out as it goes about, and never the same way twice.
  private static cave(w: number, h: number, chance: Chance): Point[] {
    const lean = [2, 3, 4, 5, 7].map(n => ({ n, by: chance.of(`lean ${n}`) * 2 * Math.PI, much: 1 / Math.sqrt(n) }));
    const most = lean.reduce((sum, l) => sum + l.much, 0);
    const drawn = this.ring(w, h, 40, turn => {
      const swell = lean.reduce((sum, l) => sum + l.much * Math.sin(l.n * turn + l.by), 0) / most;
      // Fuller than an egg toward its corners.
      const full = 1 + 0.13 * Math.sin(2 * turn) ** 2;
      return Math.min(1.08, full * (0.93 + 0.3 * swell));
    });
    // And never past the squares it was given.
    return drawn.map(([x, y]) => [Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, y))]);
  }
  // The squares within a line, those of them that hang together with the middle one.
  static squares(line: readonly Point[], [x, y, w, h]: Box, ground: Ground): number[] {
    const inside = new Set<number>();
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) { if (this.holds(line, i + 0.5, j + 0.5)) { inside.add(ground.square(i, j)); } }
    }
    const reached = new Set([this.middle(inside, ground.square(x + Math.floor(w / 2), y + Math.floor(h / 2)))]);
    for (const s of reached) {
      for (const side of Ground.sides) { const n = ground.next(s, side); if (inside.has(n)) { reached.add(n); } }
    }
    return [...reached].sort((a, b) => a - b);
  }
  private static middle(inside: ReadonlySet<number>, at: number): number {
    return inside.has(at) ? at : [...inside].reduce((a, b) => Math.abs(b - at) < Math.abs(a - at) ? b : a);
  }
  static holds(line: readonly Point[], x: number, y: number): boolean {
    let within = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[i]!, [bx, by] = line[j]!;
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) { within = !within; }
    }
    return within;
  }
}
