import type { Colour } from './brush';
import type { StructureCut as Cut } from '../structure-types';
import { Facets, type Ring } from './facets';

// How a stone that is set up is cut, told by its shape before its colour. deep: where the light goes far into it;
// pale: where it comes back.
export interface Stone { deep: Colour; pale: Colour; parts: readonly Facets[] }

type At = readonly [x: number, y: number];

// The eight stones, each on a low foot of the same make. Heights and breadths are in squares.
export class Cuts {
  static readonly all: readonly Cut[] = ['spire', 'block', 'blades', 'lozenge', 'fan', 'thicket', 'round', 'hourglass'];
  // How high the foot is, and how far it reaches from its middle.
  static readonly foot = { high: 0.2, reach: 0.44 } as const;
  static readonly base: readonly Facets[] = [
    new Facets({ rings: [[8, 0.5, 0.44, 0.02, 4], [8, 0.5, 0.42, 0.1, 48]], low: 0, high: 0.12 }),
    new Facets({ rings: [[8, 0.5, 0.34, 0.12, 4], [8, 0.5, 0.33, 0.18, 45]], low: 0.1, high: 0.2 })];
  private static readonly made: Partial<Record<Cut, Stone>> = {};
  static of(cut: Cut): Stone { return this.made[cut] ??= this[cut](); }
  // A length of six sides or so with a point to it, standing at a place of the foot and leaning so much for each square
  // that it goes up.
  private static length([at, lean]: readonly [At, At], [r, high, tip]: readonly [number, number, number],
    { n = 6, turn = 0.3, flat = 1 }: { n?: number; turn?: number; flat?: number } = {}): Facets {
    const low = 0.17, steep = Math.atan2(r, tip) * 180 / Math.PI, rings: Ring[] = [[n, turn, r, high - tip, 2.5],
      [n, turn, r * 0.98, high - tip, steep]];
    return new Facets({ rings, low, high, at, lean, flat });
  }
  // One tall stone, of six sides, that comes to a long point.
  private static spire(): Stone {
    return { deep: [10, 26, 104], pale: [128, 176, 255], parts: [this.length([[0, 0], [0.02, 0]], [0.2, 1.38, 0.42])] };
  }
  // A squat square one with a face to whoever comes, its edges and its corners taken off, and flat on top.
  private static block(): Stone {
    return { deep: [66, 0, 16], pale: [240, 44, 66],
      parts: [new Facets({ low: 0.17, high: 0.74, rings: [[4, 0, 0.32, 0.5, 0],
      [4, 0.5, 0.4, 0.5, 0], [4, 0, 0.32, 0.56, 40], [4, 0.5, 0.4, 0.54, 38], [4, 0, 0.32, 0.34, -22]] })] };
  }
  // Two thin ones that lean from one another, as if it had been split down.
  private static blades(): Stone {
    return { deep: [8, 7, 14], pale: [98, 88, 116], parts: [
      this.length([[-0.09, 0.03], [-0.16, 0]], [0.12, 1.12, 0.62], { n: 4, turn: 0.42, flat: 0.5 }),
      this.length([[0.1, -0.02], [0.2, 0.02]], [0.11, 0.84, 0.5], { n: 4, turn: 0.6, flat: 0.5 })] };
  }
  // Two points foot to foot, the lower sunk in the stone: a white one, and whole.
  private static lozenge(): Stone {
    return { deep: [96, 106, 134], pale: [255, 251, 236], parts: [new Facets({ low: 0.17, high: 1.24,
      rings: [[4, 0.5, 0.25, 0.6, 21], [4, 0.5, 0.25, 0.6, -25]] })] };
  }
  // Five that spread like the ribs of a fan, the middle one the longest.
  private static fan(): Stone {
    const parts = [-2, -1, 0, 1, 2].map(i => this.length([[i * 0.075, 0], [i * 0.24, 0.02 * Math.abs(i)]],
      [0.075, 1.16 - 0.13 * Math.abs(i), 0.18], { turn: 0.5 }));
    return { deep: [0, 72, 88], pale: [140, 248, 232], parts };
  }
  // Many of all lengths, leaning every way out of one root.
  private static thicket(): Stone {
    const all = [[-0.02, -0.08, -0.06, -0.08, 0.12, 1.08], [0.14, -0.04, 0.3, -0.06, 0.09, 0.86],
      [-0.16, -0.02, -0.34, 0, 0.09, 0.76], [0.06, 0.1, 0.1, 0.22, 0.1, 0.7], [-0.1, 0.12, -0.18, 0.26, 0.08, 0.52],
      [0.2, 0.1, 0.42, 0.16, 0.07, 0.48], [-0.22, 0.08, -0.5, 0.1, 0.06, 0.42]] as const;
    return { deep: [14, 66, 14], pale: [190, 244, 120], parts: all.map(([x, y, a, b, r, high], i) =>
      this.length([[x, y], [a, b]], [r, high, r * 1.7], { turn: 0.17 * i })) };
  }
  // One cut all round in small faces, sunk a little in the stone.
  private static round(): Stone {
    const rings = [[8, 0, 0.32, 0.5, 0], [8, 0.5, 0.32, 0.55, 26], [8, 0, 0.29, 0.66, 52],
      [8, 0.5, 0.32, 0.45, -26]] as const;
    return { deep: [120, 40, 0], pale: [255, 206, 96], parts: [new Facets({ low: 0.17, high: 0.84, rings })] };
  }
  // Narrow in its middle and wide at both ends, like a glass that sand runs in.
  private static hourglass(): Stone {
    return { deep: [54, 14, 96], pale: [220, 156, 255], parts: [
      new Facets({ low: 0.17, high: 0.74, rings: [[6, 0, 0.27, 0.22, 4], [6, 0, 0.27, 0.26, 25]] }),
      new Facets({ low: 0.56, high: 1.24,
        rings: [[6, 0, 0.25, 1.02, -24], [6, 0, 0.25, 1.04, 32], [6, 0.5, 0.2, 1.14, 50]] })] };
  }
}
