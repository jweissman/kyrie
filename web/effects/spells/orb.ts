import type { Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import type { Four, Piece } from './piece';

// A ball of force at a moment: where it stands on the floor, and how wide it is from its middle; how it lies, as it has
// rolled; how clear it is, and how much of it has closed; which way it was pushed last, and how many seconds since; and
// for how many it has been open, once it is.
export interface Orbed { key: string; at: Point; far: number; lies: Four; clear: number; rises: number; pushed?: Point;
  since: number; broke?: number }

// Resilient Sphere as it is seen (DR-735): the one ward with no pane in it, a whole ball that nothing passes.
export class Orb {
  // How long it is seen to go; and how high its middle is, in parts of how wide it is.
  static readonly lasts = { breaks: 0.5 } as const;
  static readonly high = 0.87;
  // As it was, rolled on by a way over the floor, down the page being more.
  static rolled([x, y, z, v]: Four, [dx, dy]: Point, far: number): Four {
    const went = Math.hypot(dx, dy);
    if (went < 1e-5) { return [x, y, z, v]; }
    const half = went / far / 2, s = Math.sin(half) / went, w = Math.cos(half), a = -dy * s, b = dx * s;
    const out = [w * x + a * v + b * z, w * y + b * v - a * z, w * z + a * y - b * x, w * v - a * x - b * y] as const;
    const long = Math.hypot(...out);
    return [out[0] / long, out[1] / long, out[2] / long, out[3] / long];
  }
  static much({ broke = 0 }: Orbed): number { return 1 - F.soft(broke / this.lasts.breaks); }
  static at(one: Orbed): Shown {
    const { key, at, far, lies, clear, rises, pushed = [1, 0], since, broke = 0 } = one, much = this.much(one);
    if (much <= 0) { return F.nothing; }
    // It swells as it opens.
    const R = far * (1 + 0.3 * F.nears(broke, 6)), wide = R * 1.06, turn = Math.atan2(-pushed[1], pushed[0]);
    const [back, near] = [-1, 1].map((side): Piece => ({ of: 'orbBody', at, up: far * this.high,
      row: at[1] + side * far * 0.6, box: [-wide, -wide, wide, wide], form: [R, side, broke ? 1 : clear, rises],
      turned: lies, self: [turn, since, much, 0] }));
    return { ...F.nothing, among: [back!, ...broke ? this.flecks(one) : [], near!],
      lights: [{ key: `${key}/light`, at, substance: 'force', shape: 'none', size: 1, reach: far * 2.6,
        bright: (0.28 + 0.4 * clear) * rises * much }] };
  }
  private static flecks({ key, at: [x, y], far, broke = 0 }: Orbed): Piece[] {
    const { breaks } = this.lasts, many = 22;
    return Array.from({ length: many }, (_, i): Piece => {
      const [a, b] = F.own(`${key}/${i}`), turn = (i + a / 64) / many * 2 * Math.PI;
      const out = far * (1 + (0.5 + b / 64) * F.nears(broke, 5)), way: Point = [Math.cos(turn), Math.sin(turn)];
      const long = 0.06 + 0.1 * (1 - broke / breaks);
      return { of: 'wardFleck', at: [x + way[0] * out, y], up: far * this.high + way[1] * out - 2 * broke * broke,
        row: y + far * 0.6, box: [-long, -0.03, long, 0.03], way, form: [1 - broke / breaks, 0, 0, 0] };
    });
  }
  // The same on a plain canvas, one side of it at a time: its edge, and its three rings as far as that side has them.
  static plain(this: void, [one, side]: readonly [Orbed, number], on: CanvasRenderingContext2D, put: Point,
    unit: number): void {
    const { far, clear, rises } = one;
    on.save();
    on.translate(put[0], put[1] - far * Orb.high * unit);
    on.scale(unit * far, unit * far);
    on.globalAlpha = Orb.much(one) * rises * (side < 0 ? 0.5 : 1);
    Object.assign(on, { lineWidth: 0.03, strokeStyle: `rgba(214, 229, 255, ${0.5 + 0.4 * clear})`,
      fillStyle: 'rgba(150, 186, 255, 0.13)' });
    if (side > 0) {
      on.beginPath();
      on.arc(0, 0, 1, 0, 7);
      on.fill();
      on.stroke();
    }
    on.beginPath();
    Orb.rings(one.lies, side, on);
    on.stroke();
    on.restore();
  }
  private static rings([x, y, z, w]: Four, side: number, on: CanvasRenderingContext2D): void {
    // Where the three lines through it lie now: each ring goes round by two of them.
    const lines = [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)],
      [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
      [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]] as const;
    for (const [n, a] of lines.entries()) {
      const b = lines[(n + 1) % 3]!;
      let drawn = false;
      for (let i = 0; i <= 36; i++) {
        const c = Math.cos(i / 18 * Math.PI), s = Math.sin(i / 18 * Math.PI), py = a[1] * c + b[1] * s;
        const px = a[0] * c + b[0] * s, pz = a[2] * c + b[2] * s, here = (py + pz) * side >= 0;
        if (here && drawn) { on.lineTo(px, (py - pz) * 0.7071); } else if (here) { on.moveTo(px, (py - pz) * 0.7071); }
        drawn = here;
      }
    }
  }
}
