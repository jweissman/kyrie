import type { Box, PlanRoom, Point } from '../plan-types';

// The lines of a drawing, as the paths of an SVG: points in squares of the plan, told in the drawing's own units.
export class InkPath {
  // How many units a square is across.
  static readonly unit = 20;
  static say(n: number): string { return String(Math.round(n * 10) / 10); }
  static at(x: number, y: number): string { return `${this.say(x * this.unit)} ${this.say(y * this.unit)}`; }
  static line(points: readonly Point[]): string {
    return `M${points.map(([x, y]) => this.at(x, y)).join('L')}Z`;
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
  static room(r: PlanRoom): string {
    return r.shape === 'cave' || r.shape === 'round' ? this.curve(r.outline) : this.line(r.outline);
  }
}
