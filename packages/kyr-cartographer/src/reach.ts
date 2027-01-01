import type { Point } from './plan-types';

interface Grid { wide: number; tall: number; fine: number; step: Uint8Array }

// Where a body so many squares across can be on a grid of steps, told by its middle: it stands square to the page, and
// no point under it is stopped. And how far it is from one place to every other, a point at a time.
export class Reach {
  // 1 at every point such a body can have its middle over.
  readonly fits: Uint8Array;
  constructor(private readonly grid: Grid, readonly across: number) {
    const { wide, tall, fine, step } = grid, n = Math.round(across * fine);
    const sum = new Int32Array((wide + 1) * (tall + 1));
    for (let y = 0; y < tall; y++) {
      let row = 0;
      for (let x = 0; x < wide; x++) {
        row += step[y * wide + x]!; sum[(y + 1) * (wide + 1) + x + 1] = sum[y * (wide + 1) + x + 1]! + row;
      }
    }
    const back = n >> 1;
    this.fits = new Uint8Array(wide * tall);
    for (let y = back; y + n - back <= tall; y++) {
      const top = (y - back) * (wide + 1), foot = top + n * (wide + 1);
      for (let x = back; x + n - back <= wide; x++) {
        const l = x - back, r = l + n;
        if (sum[foot + r]! - sum[foot + l]! - sum[top + r]! + sum[top + l]! === 0) { this.fits[y * wide + x] = 1; }
      }
    }
  }
  // The point a place is at, in squares.
  point([x, y]: Point): number {
    const { wide, fine } = this.grid;
    return Math.floor(y * fine) * wide + Math.floor(x * fine);
  }
  // How many points such a body goes to each from the nearest of some, along rows and columns; -1 where it cannot come.
  from(...places: readonly Point[]): Int32Array {
    const { fits, grid: { wide } } = this, by = [1, -1, wide, -wide], queue = new Int32Array(fits.length);
    const far = new Int32Array(fits.length).fill(-1);
    let end = 0;
    for (const s of places.map(p => this.point(p))) { if (fits[s] && far[s] === -1) { far[s] = 0; queue[end++] = s; } }
    for (let i = 0; i < end; i++) {
      const s = queue[i]!;
      for (let k = 0; k < 4; k++) {
        const n = s + by[k]!;
        if (fits[n] && far[n] === -1) { far[n] = far[s]! + 1; queue[end++] = n; }
      }
    }
    return far;
  }
  // How many points there are that such a body fits in and cannot come to from anywhere told: pockets, and lost ground.
  static lost(fits: Uint8Array, far: Int32Array): number {
    let lost = 0;
    for (let s = 0; s < fits.length; s++) { if (fits[s] && far[s] === -1) { lost++; } }
    return lost;
  }
}
