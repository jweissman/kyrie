import type { Box, Point, Side } from './plan-types';

// The squares a plan is laid on, and what stands on each: rock (nothing), or a room by its number from 1.
export class Ground {
  static readonly dx = [1, 0, -1, 0] as const;
  static readonly dy = [0, 1, 0, -1] as const;
  static readonly sides: readonly Side[] = [0, 1, 2, 3];
  readonly room: Int16Array;
  // The number of the one room a square is beside, itself among them; or several, which is -1.
  readonly beside: Int16Array;
  // from: the corner everything is told from, which stays where it is as more is laid about it.
  constructor(readonly width: number, readonly height: number, readonly from: Point = [0, 0]) {
    this.room = new Int16Array(width * height);
    this.beside = new Int16Array(width * height);
  }
  square(x: number, y: number): number { return y * this.width + x; }
  x(square: number): number { return square % this.width; }
  y(square: number): number { return Math.floor(square / this.width); }
  // A square by where it stands from the corner that stays, for a question asked of it.
  told(square: number): string { return `${this.x(square) - this.from[0]} ${this.y(square) - this.from[1]}`; }
  // The next square on a side, or -1 past the edge.
  next(square: number, side: Side): number {
    const x = this.x(square) + Ground.dx[side], y = this.y(square) + Ground.dy[side];
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? -1 : this.square(x, y);
  }
  static back(side: Side): Side { return (side + 2) % 4 as Side; }
  carve(number: number, squares: readonly number[]): void {
    for (const s of squares) { this.room[s] = number; }
    for (const s of squares) {
      for (const n of this.round(s)) {
        this.beside[n] = this.beside[n] === 0 || this.beside[n] === number ? number : -1;
      }
    }
  }
  // Those of a box, row by row.
  squares([x, y, w, h]: Box): number[] {
    return Array.from({ length: w * h }, (_, i) => this.square(x + i % w, y + Math.floor(i / w)));
  }
  // A square and the eight about it.
  round(square: number): number[] {
    const out: number[] = [], cx = this.x(square), cy = this.y(square);
    for (let y = Math.max(0, cy - 1); y <= Math.min(this.height - 1, cy + 1); y++) {
      for (let x = Math.max(0, cx - 1); x <= Math.min(this.width - 1, cx + 1); x++) { out.push(this.square(x, y)); }
    }
    return out;
  }
  // Which side of one square the next one is on.
  side(from: number, to: number): Side {
    return to === from + 1 ? 0 : to === from + this.width ? 1 : to === from - 1 ? 2 : 3;
  }
}
