import type { City, CityGround } from 'kyr-cartographer';
import type { Point } from 'kyr-cartographer/src/plan-types';
import type { CityMesh, How, U, V } from './city-mesh';
import { Flat } from './flat';

// The ground as it stands: how high it is at any place, and whatever lies on it laid along it, cut where it bends.
export class CityLand {
  private readonly ground: CityGround;
  private readonly down: number;
  // How far past the plan's own edge the ground goes on, as it was at the edge.
  static readonly past = 260;
  constructor({ ground }: Pick<City, 'ground'>) {
    this.ground = ground;
    this.down = ground.heights.length / ground.across;
  }
  private corner(i: number, j: number): number {
    const { across, heights } = this.ground;
    return heights[Math.max(0, Math.min(this.down - 1, j)) * across + Math.max(0, Math.min(across - 1, i))]!;
  }
  // Each square of the net is two flat halves, either side of the line from its upper left to its lower right.
  high([x, y]: Point): number {
    const { step } = this.ground, [i, j] = [Math.floor(x / step), Math.floor(y / step)], [u, v] = [x / step - i, y / step - j];
    const [a, d] = [this.corner(i, j), this.corner(i + 1, j + 1)];
    return u > v ? a + (this.corner(i + 1, j) - a) * (u - v) + (d - a) * v
      : a + (this.corner(i, j + 1) - a) * (v - u) + (d - a) * u;
  }
  // A flat piece with no corner turned in, laid on the ground. on: where a place is on the picture of it.
  laid(mesh: CityMesh, piece: readonly Point[], on: (at: Point) => U, how: Omit<How, 'out'>): void {
    const { step } = this.ground, xs = piece.map(p => p[0]), ys = piece.map(p => p[1]);
    const [l, r] = [Math.floor(Math.min(...xs) / step), Math.ceil(Math.max(...xs) / step)];
    const [t, b] = [Math.floor(Math.min(...ys) / step), Math.ceil(Math.max(...ys) / step)];
    for (let j = t; j < b; j++) {
      const row = Flat.cut(Flat.cut(piece, [0, 1], j * step), [0, -1], -(j + 1) * step);
      for (let i = l; i < r && row.length > 2; i++) {
        const cell = Flat.cut(Flat.cut(row, [1, 0], i * step), [-1, 0], -(i + 1) * step), past = (i - j) * step;
        if (cell.length < 3) { continue; }
        for (const half of [Flat.cut(cell, [1, -1], past), Flat.cut(cell, [-1, 1], -past)]) {
          const points = half.map((p): V => [p[0], p[1], this.high(p)]);
          mesh.face(points, half.map(on), { ...how, out: [0, 0, 1], smooth: half.map(p => this.faces(p)) });
        }
      }
    }
  }
  // Which way the ground faces about a place, smoothly.
  faces([x, y]: Point): V {
    const far = this.ground.step * 0.6, a = (this.high([x - far, y]) - this.high([x + far, y])) / (2 * far);
    const b = (this.high([x, y - far]) - this.high([x, y + far])) / (2 * far), long = Math.hypot(a, b, 1);
    return [a / long, b / long, 1 / long];
  }
}
