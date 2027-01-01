import type { Point } from 'kyr-cartographer';
import type { ArenaGround } from '../arena-ground';
import type { Stands } from '../../../src/dive/dive-told';

// Where the fights of the first floor are, in the arena under the hall (src/world), and where each who fights stands:
// the middle of a room, and the way the four come into it.
interface Spot { at: Point; way: Point }
export class DivePlaces {
  static readonly arena = 'under-the-hall';
  static readonly starts: Point = [10, 16.2];
  // The stair down, which the last of the ways leads to.
  static readonly stair: Point = [44, 41];
  static readonly rooms: readonly Spot[] = [{ at: [11.5, 24.4], way: [0, 1] }, { at: [34.3, 24.6], way: [1, 0] },
    { at: [44.5, 37.7], way: [0, 1] }];
  // How far off each rank is from the middle, and how far apart those of a rank are.
  private static readonly ranks = { ours: [1, 2.65], theirs: [1.2, 2.2] } as const;
  private static readonly apart = { ours: 1.4, theirs: 1.1 } as const;
  private static readonly most = 4;
  constructor(private readonly ground: ArenaGround) {}
  // Everyone's own place in a room, by who they are.
  all(room: number, stands: readonly Stands[]): Map<string, Point> {
    const out = new Map<string, Point>(), { ranks, most } = DivePlaces;
    for (const ours of [true, false]) {
      const side = stands.filter(s => s.ours === ours && s.hp > 0);
      const rows = ours ? [side.filter(s => s.front), side.filter(s => !s.front)]
        : [side.slice(0, most), side.slice(most)];
      for (const [r, row] of rows.entries()) {
        // Whoever stands behind is seen between two of those before them, and not over one.
        const between = r && (rows[0]!.length - row.length) % 2 === 0 ? 0.5 : 0;
        const aside = row.map((_, i) => (i - (row.length - 1) / 2 + between) * DivePlaces.apart[ours ? 'ours' : 'theirs']);
        const at = this.abreast(room, ours ? -ranks.ours[r]! : ranks.theirs[r]!, aside);
        for (const [i, { id }] of row.entries()) { out.set(id, at[i]!); }
      }
    }
    return out;
  }
  // Those of a rank, as far apart as they may be; and nearer to one another where a wall is, so that nobody is put out
  // through it.
  private abreast(room: number, ahead: number, aside: readonly number[]): Point[] {
    const { at: [x, y], way: [dx, dy] } = DivePlaces.rooms[room]!;
    for (const part of [1, 0.9, 0.8, 0.7, 0.6]) {
      const all = aside.map(by => [x + dx * ahead - dy * by * part, y + dy * ahead + dx * by * part] as const);
      const stood = all.map(to => this.ground.stood(to));
      if (stood.every((at, i) => Math.hypot(at[0] - all[i]![0], at[1] - all[i]![1]) < 0.2)) { return stood; }
    }
    return aside.map(() => [x + dx * ahead, y + dy * ahead]);
  }
  // Before somebody, toward whoever comes at them.
  before(room: number, [x, y]: Point): Point {
    const { way: [dx, dy] } = DivePlaces.rooms[room]!;
    return this.ground.stood([x + dx * 0.85, y + dy * 0.85]);
  }
  // Beside whoever is struck, a blow's length off.
  static beside([x, y]: Point, [tx, ty]: Point, far: number): Point {
    const long = Math.hypot(tx - x, ty - y) || 1, part = Math.max(0, long - far) / long;
    return [x + (tx - x) * part, y + (ty - y) * part];
  }
}
