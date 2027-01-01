import { quay } from './quay-measures';
import type { Line, U, V } from './solid-types';
import type { Solids } from './solids';

interface Jar { lid?: boolean; shade?: number; lean?: number }

// The jars of a store, of three shapes: one with a foot; one broad and low; and one that comes to a point, and stands
// in a bed of sand.
export class QuayJars {
  static readonly footed: Line = [[0, 0], [0.2, 0], [0.235, 0.03], [0.225, 0.08], [0.24, 0.14], [0.33, 0.32],
    [0.41, 0.54], [0.45, 0.74], [0.44, 0.9], [0.37, 1.03], [0.26, 1.11], [0.205, 1.18], [0.245, 1.27], [0.26, 1.3],
    [0.24, 1.325], [0.185, 1.32], [0.16, 1.26], [0.16, 1.05], [0, 1.05]];
  static readonly broad: Line = [[0, 0], [0.26, 0], [0.3, 0.03], [0.3, 0.07], [0.4, 0.2], [0.475, 0.38], [0.49, 0.54],
    [0.44, 0.7], [0.35, 0.79], [0.32, 0.83], [0.36, 0.88], [0.375, 0.91], [0.35, 0.935], [0.3, 0.93], [0.27, 0.86],
    [0.27, 0.62], [0, 0.62]];
  static readonly pointed: Line = [[0, 0], [0.07, 0.02], [0.16, 0.2], [0.24, 0.42], [0.29, 0.66], [0.31, 0.86],
    [0.27, 0.98], [0.15, 1.07], [0.11, 1.14], [0.1, 1.28], [0.135, 1.32], [0.14, 1.36], [0.115, 1.375], [0.08, 1.36],
    [0.07, 1.2], [0, 1.2]];
  // Where the ears of each go from and to: how far out, and how high.
  private static readonly ears = new Map<Line, Line>([
    [QuayJars.footed, [[0.2, 1.17], [0.36, 1.14], [0.43, 0.98], [0.43, 0.84]]],
    [QuayJars.broad, [[0.4, 0.74], [0.53, 0.72], [0.53, 0.56], [0.46, 0.5]]],
    [QuayJars.pointed, [[0.1, 1.26], [0.22, 1.25], [0.25, 1.12], [0.25, 0.99]]]]);
  private static readonly lid: Line = [[0, 0], [0.26, 0], [0.28, 0.03], [0.25, 0.065], [0.07, 0.085], [0.055, 0.13],
    [0.07, 0.16], [0, 0.18]];
  // What has blown and been swept about its foot.
  private static readonly swept: Line = [[0.33, 0], [0.28, 0.02], [0.2, 0.04], [0, 0.045]];
  constructor(private readonly of: Solids) {}
  put(): void {
    const { of, of: { chance: r } } = this, { mouth: { x } } = quay, { footed, broad, pointed } = QuayJars;
    of.piece({ at: [x - 0.1, 1.7, 0.02], half: [1.25, 0.95, 0.12], stuff: 'dirt', rough: 0.06, round: 0.08, shade: 2.3,
      fine: 0.2 });
    of.beam([x - 1.4, 2.72, 0.06], [x + 1.2, 2.72, 0.06], [0.13, 0.2], { stuff: 'wood', rough: 0.012, round: 0.03 });
    for (const [y, all] of [[2.35, [-1.02, -0.42, 0.2, 0.82]], [1.62, [-0.74, -0.1, 0.5]]] as const) {
      for (const aside of all) {
        this.jar([x + aside + r.of(-0.05, 0.05), y + r.of(-0.05, 0.05), 0], pointed, r.of(0.68, 0.8), { lean: 0.07 });
      }
    }
    this.jar([x - 0.98, 3.5, 0], footed, 0.84, { lid: true }); this.jar([x + 0.96, 3.42, 0], footed, 0.64);
    this.jar([6.5, 4.92, 0], footed, 0.7, { lid: true });
    this.jar([2.6, 4.92, 0], broad, 0.92); this.jar([1.15, 4.9, 0], broad, 0.72, { shade: 0.8 });
  }
  private static sized(line: Line, size: number): Line { return line.map(([a, b]) => [a * size, b * size]); }
  private jar(at: V, kind: Line, size: number,
    { lid, shade = this.of.chance.of(0.82, 1.12), lean = 0.03 }: Jar = {}): void {
    const { of, of: { chance: r } } = this, { ears, sized, swept, lid: cover } = QuayJars, turn = r.of(-0.5, 0.5);
    of.turned(at, sized(kind, size), 'clay', { shade, lean: [r.of(-lean, lean), r.of(-lean, lean)] });
    for (const way of [turn, turn + Math.PI]) {
      const on = sized(ears.get(kind)!, size).map(p => QuayJars.at(at, p, way));
      for (const [i, p] of on.slice(1).entries()) {
        of.beam(on[i]!, p, [0.075 * size, 0.055 * size], { stuff: 'clay', round: 0.02, rough: 0.004, shade,
          cast: false });
      }
    }
    of.turned([at[0], at[1], at[2] - 0.01], sized(swept, size), 'dirt', { shade: 0.8, cast: false });
    if (lid) { of.turned([at[0], at[1], at[2] + 1.3 * size], sized(cover, size), 'wood'); }
  }
  private static at([x, y, z]: V, [out, up]: U, way: number): V {
    return [x + Math.cos(way) * out, y + Math.sin(way) * out, z + up];
  }
}
