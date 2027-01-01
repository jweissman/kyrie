import type { Point } from '../effect-types';

// A place on a ball, by its two turns: which way off the middle, on the floor; and how far up, the crown being a
// quarter turn.
export type OnGlobe = readonly [way: number, high: number];
// Which pane of it: the row, from the floor up, and how many on from the first of that row.
export type PaneOf = readonly [row: number, n: number];

// The panes that a globe is leaded of (DR-735, OR-14363): rows of them, one over another with their joints apart, and
// one round pane at the crown. Whoever draws it has them from here, the card's program as well (globeBody).
export class GlobeShape {
  private static readonly turn = 2 * Math.PI;
  // How high it is to its breadth. Height is added to depth here, and a whole half ball would be seen as an egg; one
  // so low has the outline of a ball, and its foot is still the round on the floor that it is.
  static readonly high = 0.5;
  // Where each row ends, in degrees over the floor, and how many panes it has. The crown's is so great that whoever
  // stands in the middle is seen through it from the feet to the head, with no lead before them.
  static readonly rows = [[20, 14], [39, 12], [58, 10], [90, 1]] as const;
  static low(row: number): number { return row ? GlobeShape.rows[row - 1]![0] * Math.PI / 180 : 0; }
  static top(row: number): number { return GlobeShape.rows[row]![0] * Math.PI / 180; }
  // How far on the first pane of a row begins, in panes.
  private static apart(row: number): number { return row % 2 ? 0.5 : 0; }
  static readonly all: readonly PaneOf[] = GlobeShape.rows.flatMap(([, many], row) =>
    Array.from({ length: many }, (_, n): PaneOf => [row, n]));
  static of([way, high]: OnGlobe): PaneOf {
    const { rows, turn } = this, up = high * 180 / Math.PI, row = Math.max(0, rows.findIndex(([top]) => up <= top));
    const many = rows[row]![1], n = Math.floor(way / turn * many + this.apart(row));
    return [row, (n % many + many) % many];
  }
  static middle([row, n]: PaneOf): OnGlobe {
    const many = this.rows[row]![1];
    return many === 1 ? [0, Math.PI / 2]
      : [(n + 0.5 - this.apart(row)) / many * this.turn, (this.low(row) + this.top(row)) / 2];
  }
  // Round its edge, so many places to a side; the last is not the first again.
  static edge([row, n]: PaneOf, fine = 3): readonly OnGlobe[] {
    const many = this.rows[row]![1], [low, top] = [this.low(row), this.top(row)], steps = many === 1 ? 24 : fine;
    const way = (i: number): number => (n + i / steps - this.apart(row)) / many * this.turn;
    const under = Array.from({ length: many === 1 ? steps : steps + 1 }, (_, i): OnGlobe => [way(i), low]);
    return many === 1 ? under : [...under, ...under.map(([a]): OnGlobe => [a, top]).reverse()];
  }
  // Where that is on the screen from its middle on the floor, in squares, up being more; and whether it is on the side
  // that is toward the eye.
  static put([way, high]: OnGlobe, R: number): Point {
    const out = Math.cos(high) * R;
    return [out * Math.cos(way), Math.sin(high) * R * GlobeShape.high - out * Math.sin(way)];
  }
  static near([way, high]: OnGlobe): boolean {
    return Math.sin(high) / GlobeShape.high + Math.cos(high) * Math.sin(way) > 0;
  }
  // The rows and the joints, as a program of the card has them: of a row, its foot and its top; how many; and how far
  // on it begins.
  static get told(): string {
    const row = (i: number): string => `vec4(${[this.low(i), this.top(i), this.rows[i]![1], this.apart(i)]
      .map(x => x.toFixed(4)).join(', ')})`;
    return `const float HIGH = ${this.high.toFixed(4)};
vec4 row(float i) { return i < 0.5 ? ${row(0)} : i < 1.5 ? ${row(1)} : i < 2.5 ? ${row(2)} : ${row(3)}; }
float rowAt(float high) { return high < ${this.top(0).toFixed(4)} ? 0.0 : high < ${this.top(1).toFixed(4)} ? 1.0 : high < ${this.top(2).toFixed(4)} ? 2.0 : 3.0; }`;
  }
}
