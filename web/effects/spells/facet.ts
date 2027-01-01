import type { Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';

// A small clear pane that something shot has been stopped by: where its middle is, how high; which way what came goes;
// how many seconds since; and how much of it there is, from 0 to 1.
export interface Faceted { key: string; at: Point; up: number; way: Point; since: number; much: number }

// Protection from Arrows as it is seen (DR-735): nothing, but where a shaft is stopped, a six-sided facet of force
// across its way, with rings running out in it from the head.
export class Facet {
  // How far before the middle of a shaft its head is; how large it is from the middle to a corner, in squares.
  static readonly ahead = 0.27;
  private static readonly is = { large: 0.36, least: 0.42 } as const;
  // Its breadth across the floor as it is seen, so many squares aside and up for each of its own; never edge on.
  private static across([x, y]: Point): Point {
    const { least } = this.is, aside = -y, seen = Math.max(least, Math.abs(aside)) * (aside < 0 ? -1 : 1);
    return [seen, -x * Math.sqrt(1 - seen * seen) / (Math.abs(x) || 1)];
  }
  static at({ key, at, up, way, since, much }: Faceted): Shown {
    const { large } = this.is, [a, b] = this.across(way), wide = large * Math.abs(a) + 0.04;
    const tall = large * (1 + Math.abs(b)) + 0.04;
    return { ...F.nothing, among: [{ of: 'wardFacet', at, up, box: [-wide, -tall, wide, tall], row: at[1] + 0.05,
      form: [a, b, since, much], turned: [large, 0, 0, 0] }],
    lights: [{ key: `${key}/light`, at, substance: 'force', shape: 'none', size: 1, reach: 1.5,
      bright: 0.42 * much * Math.min(1, since * 20) * (0.3 + 0.7 * Math.exp(-since * 3)) }] };
  }
  // The same on a plain canvas: its edge, and one ring.
  static plain(this: void, { up, way, since, much }: Faceted, on: CanvasRenderingContext2D, put: Point,
    unit: number): void {
    const [a, b] = Facet.across(way), { large } = Facet.is;
    on.save();
    on.transform(unit * a, -unit * b, 0, -unit, put[0], put[1] - up * unit);
    for (const [far, sides, ink] of [[large, 6, 0.85], [Math.min(1, since * 4) * large * 0.7, 20, 0.6]] as const) {
      on.beginPath();
      for (let i = 0; i <= sides; i++) {
        const turn = i / sides * 2 * Math.PI;
        on.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
      }
      Object.assign(on, { lineWidth: 0.03, strokeStyle: `rgba(232, 241, 255, ${ink * much})`,
        fillStyle: `rgba(150, 186, 255, ${0.14 * much})` });
      on.fill();
      on.stroke();
    }
    on.restore();
  }
}
