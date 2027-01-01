import type { Box, Point } from './plan-types';

// The same four lengths of wax in the floor painting, the loose picture, the feet and the fall.
// Each wick has a little daylight on either side even at the scale of the pointing mask.
export class Candles {
  static readonly radius = 0.07;
  static readonly wax = [
    { x: -0.27, y: 0.04, height: 0.26 }, { x: -0.09, y: -0.08, height: 0.36 },
    { x: 0.09, y: 0.08, height: 0.21 }, { x: 0.27, y: -0.01, height: 0.3 },
  ];
  static readonly feet: Point[] = this.wax.map(({ x, y }) => [x, y]);
  static foot(x: number, y: number): Box {
    const a = this.wax.reduce((v, p) => Math.max(v, Math.abs(p.x)), 0) + this.radius;
    const b = this.wax.reduce((v, p) => Math.max(v, Math.abs(p.y)), 0) + this.radius;
    return [x - a, y - b, 2 * a, 2 * b];
  }
}
