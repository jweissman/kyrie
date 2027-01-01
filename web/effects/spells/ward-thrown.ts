import type { Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import type { Piece } from './piece';

// A blow that a shield of force throws back (DR-735): off the pane, to whoever struck it; and how many seconds since.
// still: it stands halfway and pales, for whoever would have nothing move.
export interface Thrown { key: string; from: Point; to: Point; since: number; still?: boolean }
interface Where { at: Point; up: number; way: Point; much: number; wide: number }

// The light of it: a bowed edge of light that goes off the pane the way the blow came, grows as it goes, draws threads
// of light after it, and breaks upon whoever it was thrown at; a function of how long since alone.
export class WardThrown {
  // dents: how long the pane gives before it throws it; pace: how many squares it goes in a second, and least, how far
  // at the least, through whoever is near; fades: how long it takes to go, all in seconds.
  static readonly is = { dents: 0.06, pace: 19, least: 3.2, past: 0.8, fades: 0.1, up: 0.8 } as const;
  private static far({ from, to }: Thrown): number {
    return Math.max(this.is.least, Math.hypot(to[0] - from[0], to[1] - from[1]) + this.is.past);
  }
  static lasts(one: Thrown): number { return this.is.dents + this.far(one) / this.is.pace + 0.4; }
  // Where it is now, if it is on its way; which way that is on the floor; how much of it there is, and how wide.
  static where(one: Thrown): Where | undefined {
    const { dents, pace, fades, up } = this.is, { from: [x, y], to, since, still } = one, far = this.far(one);
    const off = Math.hypot(to[0] - x, to[1] - y) || 1, way: Point = [(to[0] - x) / off, (to[1] - y) / off];
    const s = since - dents, gone = still ? far * 0.45 : Math.min(far, s * pace);
    const much = still ? Math.max(0, 1 - since / 0.4)
      : Math.min(1, s * 30) * (1 - F.soft((s - far / pace + fades) / fades));
    return s <= 0 && !still || much <= 0 ? undefined : { at: [x + way[0] * gone, y + way[1] * gone],
      up: up - 0.25 * Math.min(1, gone / off), way, much, wide: 0.42 + 0.34 * F.nears(gone, 0.9) };
  }
  static at(one: Thrown): Shown {
    const now = this.where(one), breaks = this.breaks(one);
    if (!now) { return { ...F.nothing, among: breaks }; }
    const { at, up, way: [x, y], much, wide } = now, long = 0.62;
    const sheet: Piece = { of: 'wardThrown', at, up, box: [-long * 1.5, -wide, long * 0.5, wide], way: [x, -y],
      form: [much, F.part(one.key) * 9, one.since, 0], row: at[1] + 0.02 };
    return { under: [], among: [sheet, ...breaks], over: [], lights: [{ key: `${one.key}/light`, at,
      substance: 'force', shape: 'none', size: 1, reach: 2.4, bright: 0.7 * much }] };
  }
  // Flecks that go on from whoever it met, the same way, and fall.
  private static breaks(one: Thrown): Piece[] {
    const { key, from, to, since, still } = one, { dents, pace } = this.is, out: Piece[] = [];
    const off = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, s = since - dents - off / pace, lasts = 0.34;
    if (still || s <= 0 || s > lasts) { return out; }
    const [x, y] = [(to[0] - from[0]) / off, (to[1] - from[1]) / off];
    for (let i = 0; i < 6; i++) {
      const [a, b] = F.own(`${key}/${i}`), aside = (a / 32 - 1) * 2.6, fast = 2.5 + b / 14;
      const dx = x * fast - y * aside, dy = -y * fast - x * aside + 0.8, went = F.nears(s, 5) / 5;
      const far = Math.hypot(dx, dy) || 1, long = 0.04 + 0.016 * far * (1 - s / lasts);
      out.push({ of: 'wardFleck', at: [to[0] + dx * went, to[1]], up: 0.45 + dy * went - 2.2 * s * s,
        row: to[1] + 0.03, box: [-long, -0.03, long, 0.03], way: [dx / far, dy / far],
        form: [Math.min(1, (lasts - s) / 0.2), 0, 0, 0] });
    }
    return out;
  }
  // The same on a plain canvas: its edge alone, in two strokes. put: where its place on the floor is.
  static plain(this: void, one: Thrown, on: CanvasRenderingContext2D, put: Point, unit: number): void {
    const now = WardThrown.where(one);
    if (!now) { return; }
    const { up, way: [x, y], much, wide } = now;
    on.save();
    on.translate(put[0], put[1] - up * unit);
    on.scale(unit, unit);
    on.rotate(Math.atan2(y, x));
    on.lineCap = 'round';
    for (const [thick, colour] of [[0.16, `rgba(120, 160, 255, ${0.4 * much})`],
      [0.05, `rgba(240, 246, 255, ${0.95 * much})`]] as const) {
      on.beginPath();
      on.moveTo(-0.3, -wide);
      on.quadraticCurveTo(0.35, 0, -0.3, wide);
      Object.assign(on, { lineWidth: thick, strokeStyle: colour });
      on.stroke();
    }
    on.restore();
  }
}
