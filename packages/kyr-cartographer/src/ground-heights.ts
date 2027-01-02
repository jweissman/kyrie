import type { Point } from './plan-types';

// Ground that rises and falls, as a record keeps it: how high it is at every corner of its squares, row by row from the
// first, in hundredths of a square; wide and tall: how many squares it has each way. fine: how many corners there are
// to a square, where there is more than one, as of ground that has sheer edges.
export interface GroundTold { wide: number; tall: number; ups: readonly number[]; fine?: number }

// How high such ground is at any place (DR-757): the one answer that feet, eyes, people and what is pointed at go by.
// Between its corners it goes evenly from each to the next.
export class GroundHeights {
  constructor(private readonly told: GroundTold) {}
  // As it is asked for at each corner, where how high it is anywhere is known otherwise.
  static told([wide, tall]: Point, up: (x: number, y: number) => number, fine = 1): GroundTold {
    const across = wide * fine + 1;
    return { wide, tall, ...fine > 1 && { fine }, ups: Array.from({ length: across * (tall * fine + 1) }, (_, i) =>
      Math.round(up(i % across / fine, Math.floor(i / across) / fine) * 100)) };
  }
  at([x, y]: Point): number {
    const { ups, fine = 1, wide: across, tall: down } = this.told, [wide, tall] = [across * fine, down * fine];
    const [a, b] = [Math.max(0, Math.min(wide, x * fine)), Math.max(0, Math.min(tall, y * fine))];
    const [i, j] = [Math.min(wide - 1, Math.floor(a)), Math.min(tall - 1, Math.floor(b))], n = j * (wide + 1) + i;
    const [u, v] = [a - i, b - j], below = n + wide + 1;
    return ((ups[n]! * (1 - u) + ups[n + 1]! * u) * (1 - v) + (ups[below]! * (1 - u) + ups[below + 1]! * u) * v) / 100;
  }
  // How many squares it goes up for one to the east, and for one to the south.
  lean([x, y]: Point): Point {
    return [this.at([x + 0.3, y]) - this.at([x - 0.3, y]), this.at([x, y + 0.3]) - this.at([x, y - 0.3])]
      .map(n => n / 0.6) as unknown as Point;
  }
  // The place that is met, where a point of the page is a place of its own at every height (seen): asked again from
  // how high each answer is, until they agree.
  met(seen: (up: number) => Point): Point {
    let at = seen(0);
    for (let i = 0; i < 8; i++) {
      const next = seen(this.at(at));
      at = [(at[0] + next[0]) / 2, (at[1] + next[1]) / 2];
    }
    return at;
  }
}
