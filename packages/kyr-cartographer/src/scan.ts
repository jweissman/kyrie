import type { Point } from './plan-types';

export class Scan {
  // Where a level line goes into a shape and out of it, by turns, from the left, put into out.
  static row(line: readonly Point[], y: number, out: number[]): void {
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[j]!, [bx, by] = line[i]!;
      if (ay <= y !== by <= y) { out.push((bx - ax) * (y - ay) / (by - ay) + ax); }
    }
    if (out.length === 2) {
      const [a, b] = [out[0]!, out[1]!];
      if (a > b) { out[0] = b; out[1] = a; }
    } else if (out.length > 2) { out.sort((a, b) => a - b); }
  }
  // Each stretch of a picture that is within a line, by its first point and the one past its last: those points whose
  // middles are.
  static each(line: readonly Point[], [wide, tall]: Point, put: (from: number, to: number) => void): void {
    const found: number[] = [];
    const [low, high] = line.reduce(([a, b], [, y]) => [Math.min(a, y), Math.max(b, y)], [tall, 0]);
    for (let y = Math.max(0, Math.floor(low)); y < Math.min(tall, high); y++) {
      found.length = 0;
      this.row(line, y + 0.5, found);
      for (let i = 0; i + 1 < found.length; i += 2) {
        const from = Math.max(0, Math.ceil(found[i]! - 0.5)), to = Math.min(wide, Math.ceil(found[i + 1]! - 0.5));
        if (to > from) { put(y * wide + from, y * wide + to); }
      }
    }
  }
}
