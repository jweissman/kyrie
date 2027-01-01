import type { Point } from '../plan-types';

// A small drawing can turn on the floor independently of the direction of the trail.
export class TraceTurn {
  private readonly cos: number;
  private readonly sin: number;
  constructor(private x: number, private y: number, angle: number) {
    this.cos = Math.cos(angle);
    this.sin = Math.sin(angle);
  }
  at(u: number, v: number): Point {
    return [this.x + u * this.cos - v * this.sin, this.y + v * this.cos + u * this.sin];
  }
}
