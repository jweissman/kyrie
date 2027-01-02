import { grand } from './grand-measures';
import { SquaredBody } from './solid-body';
import type { Line, U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

// The king's gardens on their terraces: hedges cut low, so that nobody is hidden by one, in figures about a clipped
// tree; taller ones against the outer walls; and the water that comes down through them, out of the wall by the stair.
export class GrandGardens {
  private static readonly cone: Line = [[0.05, 0], [0.34, 0.06], [0.36, 0.2], [0.27, 0.6], [0.14, 0.98], [0, 1.15]];
  private static readonly tree: Line = [[0.08, 0], [0.08, 0.9], [0.5, 1.05], [0.72, 1.5], [0.66, 2.1], [0.36, 2.6],
    [0, 2.75]];
  constructor(private readonly of: Solids) {}
  put(): void {
    for (const x of [4.4, 31.6]) { for (const y of [11.6, 14.9, 18.2]) { this.figure([x, y]); } }
    for (const x of [1.7, 34.3]) { for (let y = 8; y < 25; y += 2.6) { this.grown([x, y]); } }
    for (const x of [11, 25]) { this.cascade(x); }
    this.park();
  }
  // What lies past his walls on either side: the wall itself, and grass and old trees under it, going into the dark.
  private park(): void {
    const { of, of: { chance: r } } = this, { up, wide } = grand;
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0.7 : wide - 0.7;
      of.piece({ at: [x, 16, 1.7], half: [0.3, 9.3, 1.7], stuff: 'wall', round: 0.05, fine: 3 });
      of.piece({ at: [x, 16, 3.45], half: [0.4, 9.4, 0.08], stuff: 'wall', shade: 1.3, round: 0.03, fine: 3 });
      // Turf, and not the stuff of a hedge, whose clumps are square where they lie flat.
      of.hung({ many: [2, 6], out: [0, 0, 1], stuff: 'grass', shade: 0.9,
        at: GrandGardens.lawn.bind(undefined, x + s * 4.4 - 4.1) });
      of.bodies.push(new SquaredBody([x + s * 4.4, 14, up - 0.6], [4.1, 19, 0.2], Ways.plain));
      for (let y = -3; y < 30; y += 2.9) {
        const size = r.of(1.5, 2.1);
        of.turned([x + s * r.of(2.4, 4.6), y, up - 0.4], GrandGardens.tree.map(([a, b]) => [a * size, b * size * 0.8]),
          'leaf', { sides: 12, shade: r.of(0.6, 0.9) });
      }
    }
  }
  private static lawn(this: void, left: number, a: number, b: number): V {
    return [left + 8.2 * a, 38 * b - 5, grand.up - 0.4];
  }
  private hedge([x, y]: U, [a, b]: U, high = 0.5): void {
    this.of.piece({ at: [x, y, grand.up + high / 2], half: [a, b, high / 2], stuff: 'leaf', round: 0.05, rough: 0.025,
      fine: 0.6 });
  }
  // One square of a knot: a border open in the middle of each side, and a cone within.
  private figure([x, y]: U): void {
    const { of } = this, out = 1.35;
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        this.hedge([x + s * out, y + t * 0.85], [0.17, 0.6]); this.hedge([x + s * 0.85, y + t * out], [0.5, 0.17]);
      }
    }
    of.turned([x, y, grand.up], GrandGardens.cone, 'leaf', { sides: 16 });
    of.piece({ at: [x, y, grand.up + 0.02], half: [1.18, 1.18, 0.03], stuff: 'dirt', round: 0, shade: 0.8 });
  }
  private grown([x, y]: U): void {
    this.of.turned([x, y, grand.up], GrandGardens.tree, 'leaf', { sides: 12, shade: this.of.chance.of(0.85, 1.15) });
  }
  private static pours(this: void, x: number, a: number, b: number): V {
    return [x + (a - 0.5) * 1.1, grand.wall + 0.5 + 0.1 * b, 1.72 - 1.35 * b];
  }
  // Out of a mouth in the wall, over a lip, into a trough at its foot.
  private cascade(x: number): void {
    const { of } = this, { wall } = grand;
    of.piece({ at: [x, wall + 0.1, 1.2], half: [0.75, 0.2, 1.2], stuff: 'wall', shade: 1.15, round: 0.04 });
    for (const s of [-1, 1]) {
      of.piece({ at: [x + s * 0.95, wall + 0.2, 1.3], half: [0.22, 0.28, 1.3], stuff: 'wall', shade: 1.6, round: 0.04 });
    }
    of.piece({ at: [x, wall + 0.2, 2.5], half: [1.25, 0.34, 0.12], stuff: 'wall', shade: 1.6, round: 0.04 });
    of.piece({ at: [x, wall + 0.34, 1.7], half: [0.62, 0.16, 0.05], stuff: 'wall', shade: 1.6, round: 0.03 });
    of.hung({ many: [10, 6], out: [0, 1, 0], stuff: 'fall', at: GrandGardens.pours.bind(undefined, x) });
    of.piece({ at: [x, wall + 0.72, 0.36], half: [1.05, 0.5, 0.01], stuff: 'pool', round: 0, cast: false });
    for (const [a, b, c, d] of [[0, 1.24, 1.2, 0.12], [-1.1, 0.72, 0.12, 0.5], [1.1, 0.72, 0.12, 0.5]] as const) {
      of.piece({ at: [x + a, wall + b, 0.24], half: [c, d, 0.24], stuff: 'wall', shade: 1.55, round: 0.04 });
    }
  }
}
