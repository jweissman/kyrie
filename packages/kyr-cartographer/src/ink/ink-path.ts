import { Chance } from '../chance';
import type { Box, FloorPlan, PlanLeaving, PlanRoom, PlanWay, Point } from '../plan-types';

// The lines of a drawing, as the paths of an SVG: points in squares of the plan, told in the drawing's own units.
export class InkPath {
  // How many units a square is across.
  static readonly unit = 20;
  // Whatever is drawn by hand is a little uneven, and always the same: by where it is on the paper.
  static readonly hand = new Chance('ink');
  static say(n: number): string { return String(Math.round(n * 10) / 10); }
  static at(x: number, y: number): string { return `${this.say(x * this.unit)} ${this.say(y * this.unit)}`; }
  // A point in the drawing's own units.
  static raw(x: number, y: number): string { return `${this.say(x)} ${this.say(y)}`; }
  static uneven(x: number, y: number, which = 0): number { return this.hand.at(x, y, which); }
  static line(points: readonly Point[], closed = true): string {
    return `M${points.map(([x, y]) => this.at(x, y)).join('L')}${closed ? 'Z' : ''}`;
  }
  // Round every point rather than through it.
  static curve(points: readonly Point[]): string {
    const [x, y] = this.middle(points.at(-1)!, points[0]!);
    return `M${this.at(x, y)}${points.map((p, i) => {
      const [a, b] = this.middle(p, points[(i + 1) % points.length]!);
      return `Q${this.at(p[0], p[1])} ${this.at(a, b)}`;
    }).join('')}Z`;
  }
  static middle(a: Point, b: Point): Point { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  static box([x, y, w, h]: Box): string {
    const { unit } = this;
    return `M${this.at(x, y)}h${this.say(w * unit)}v${this.say(h * unit)}h${this.say(-w * unit)}Z`;
  }
  // A ragged round of so many corners.
  static ragged([x, y]: Point, across: number, corners: number, which: number): Point[] {
    return Array.from({ length: corners }, (_, i): Point => {
      const turn = (i + this.uneven(x * 70 | 0, y * 70 | 0, which + i) * 0.8) / corners * 2 * Math.PI;
      const far = across * (0.7 + 0.5 * this.uneven(x * 50 | 0, y * 50 | 0, which + 20 + i));
      return [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
    });
  }
  static room(r: PlanRoom): string {
    return r.shape === 'cave' || r.shape === 'round' ? this.curve(r.outline) : this.line(r.outline);
  }
  // A corridor by its middle: with its corners where it was cut, and wandering where it was not. One that goes on out
  // of what is known goes on to the edge of its last square.
  static way(plan: FloorPlan, way: PlanWay): string {
    const at = way.squares.map((s): Point => [s % plan.width + 0.5, Math.floor(s / plan.width) + 0.5]);
    if (way.open !== undefined) {
      const [x, y] = at.at(-1)!, d = way.open;
      at.push([x + [0.5, 0, -0.5, 0][d]!, y + [0, 0.5, 0, -0.5][d]!]);
    }
    if (plan.made !== 'cave') {
      return this.line(at.filter((_, i) => !i || i === at.length - 1
        || at[i - 1]![0] !== at[i + 1]![0] && at[i - 1]![1] !== at[i + 1]![1]), false);
    }
    const bent = at.map(([x, y], i): Point => i < 1 || i > at.length - 2 ? [x, y]
      : [x + (this.uneven(x * 2, y * 2, 5) - 0.5) * 0.34, y + (this.uneven(x * 2, y * 2, 6) - 0.5) * 0.34]);
    const [first, last] = [bent[0]!, bent.at(-1)!];
    return `M${this.at(first[0], first[1])}${bent.slice(1, -1).map((p, i) => {
      const [a, b] = this.middle(p, bent[i + 2]!);
      return `Q${this.at(p[0], p[1])} ${this.at(a, b)}`;
    }).join('')}L${this.at(last[0], last[1])}`;
  }
  // The floor of a stair or a passage that leaves, and half a square of the room it leaves, so that no wall is between.
  static mouth({ at: [x, y, w, h], side }: PlanLeaving): Box {
    const into = 0.5, off = 0.03;
    switch (side) {
      case 0: return [x - into, y + off, w + into, h - 2 * off];
      case 2: return [x, y + off, w + into, h - 2 * off];
      case 1: return [x + off, y - into, w - 2 * off, h + into];
      default: return [x + off, y, w - 2 * off, h + into];
    }
  }
  // The edge of a patch of squares, round its corners: of water, of ground that lies higher.
  static patch(squares: ReadonlySet<number>, width: number): string {
    const next = new Map<string, Point[]>();
    for (const s of squares) {
      const x = s % width, y = Math.floor(s / width);
      const sides: [boolean, Point, Point][] = [[squares.has(s - width), [x, y], [x + 1, y]],
        [squares.has(s + 1), [x + 1, y], [x + 1, y + 1]], [squares.has(s + width), [x + 1, y + 1], [x, y + 1]],
        [squares.has(s - 1), [x, y + 1], [x, y]]];
      for (const [shared, a, b] of sides) {
        if (!shared) { next.set(a.join(), [...next.get(a.join()) ?? [], b]); }
      }
    }
    const loops: Point[][] = [];
    for (const from of next.keys()) {
      const loop: Point[] = [];
      for (let to = next.get(from)?.pop(); to; to = next.get(to.join())?.pop()) { loop.push(to); }
      if (loop.length) { loops.push(loop); }
    }
    return loops.map(loop => this.curve(this.eased(loop))).join('');
  }
  // Each corner drawn toward its two neighbours, and then a little out of line.
  private static eased(loop: readonly Point[]): Point[] {
    const n = loop.length;
    return loop.map(([x, y], i): Point => {
      const [a, b] = [loop[(i + n - 1) % n]!, loop[(i + 1) % n]!];
      return [x * 0.4 + (a[0] + b[0]) * 0.3 + (this.uneven(x, y, 61) - 0.5) * 0.24,
        y * 0.4 + (a[1] + b[1]) * 0.3 + (this.uneven(x, y, 62) - 0.5) * 0.24];
    });
  }
}
