import type { Point } from 'kyr-cartographer';
import type { ArenaLens } from './arena-lens';

type Both = [number, number];
type Box = readonly [left: number, top: number, right: number, bottom: number];
// What a storey is looked at through: as much of the lens as whoever lays its tiles asks for.
export type Seeing = Pick<ArenaLens, 'scale' | 'going' | 'ahead' | 'square' | 'view'>;

// Where the eye is over a building of several storeys: so far over the middle of the view that what is higher is a
// little larger and what is lower a little smaller, and each slides over the next as the view goes. A square of height
// is so much up the page, as a wall is painted. The nearer one looks, the nearer the eye has come down.
export class ArenaEye {
  static readonly rise = 1.15;
  // How far off the eye is, in points of the page, to the shorter side of the view; and how much of the way to it a
  // storey may be.
  private static readonly off = 3.3;
  private static readonly most = 0.7;
  static focal([wide, tall]: readonly [number, number]): number { return ArenaEye.off * Math.min(wide, tall); }
  // How many times as large a storey is drawn that lies so many squares over the one that is stood on.
  static nearer(up: number, scale: number, size: readonly [number, number]): number {
    return 1 / (1 - Math.min(ArenaEye.most, up * scale / this.focal(size)));
  }
  // The same lens for such a storey.
  static storey(lens: ArenaLens, size: readonly [number, number], up: number): Seeing {
    const { scale, going } = lens, by = this.nearer(up, scale, size), middle = [size[0] / 2, size[1] / 2] as const;
    const [x, y] = lens.view([0, -ArenaEye.rise * up]);
    const from = [middle[0] + (x - middle[0]) * by, middle[1] + (y - middle[1]) * by] as Both, own = scale * by;
    return new ArenaEye(own, going * this.nearer(up, going, size), this.ahead(lens, size, up), from);
  }
  // from: where the first square of the storey is on the page.
  private constructor(readonly scale: number, readonly going: number, readonly ahead: Box,
    private readonly from: Both) {}
  view([a, b]: Point): Both { return [this.from[0] + a * this.scale, this.from[1] + b * this.scale]; }
  square([a, b]: Point): Both { return [(a - this.from[0]) / this.scale, (b - this.from[1]) / this.scale]; }
  private static ahead({ ahead: [l, t, r, b], going }: ArenaLens, size: readonly [number, number], up: number): Box {
    const by = this.nearer(up, going, size), [x, y] = [(l + r) / 2, (t + b) / 2], down = y + ArenaEye.rise * up;
    return [x + (l - x) / by, down + (t - y) / by, x + (r - x) / by, down + (b - y) / by];
  }
}
