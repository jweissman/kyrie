import type { PlanWindow } from '../plan-types';
import type { Colour } from './brush';
import { Tracery } from './tracery';
import type { Sheet } from './sheet';

// The windows of a building in its walls: the night in them from within, and its own light from without; and in
// one that is stained, its colours both ways.
export class Panes {
  private static readonly pale: Colour = [208, 196, 172];
  private static readonly night: Colour = [84, 112, 158];
  private static readonly lit: Colour = [246, 188, 104];
  // The glass of a stained window: the ground of one light and of the other, and what is set in the middle of each.
  static readonly glass: readonly Colour[] = [[46, 74, 150], [142, 36, 42], [40, 104, 96]];
  private static readonly gold: Colour = [222, 172, 82];
  // Which colour of the glass a light of a window has: its left or its upper, 0, and the other, 1.
  static coloured(which: number, light: number): number { return (which + light) % this.glass.length; }
  readonly tracery?: Tracery;
  readonly rgb = new Float32Array(3);
  // Whether what was asked for last shines of itself.
  glows = false;
  // Which window each point of a wall is in, one more than its place among them.
  private readonly on: Uint16Array;
  private readonly windows: readonly PlanWindow[];
  constructor(private readonly sheet: Sheet) {
    const { plan, wide, tall, unit, from, wall } = sheet;
    this.windows = plan.shapes?.windows ?? []; this.on = new Uint16Array(wide * tall);
    if (this.windows.some(w => w.tracery)) { this.tracery = new Tracery(sheet); }
    for (const [i, { at: [x, y], side, wide: across }] of this.windows.entries()) {
      const deep = wall.thick + 0.12, half = across / 2, near = side < 2 ? -0.02 : -deep;
      const [l, t, w, h] = side % 2 ? [x - half, y + near, across, deep] : [x + near, y - half, deep, across];
      const start = Math.max(0, Math.round((l - from.left) * unit));
      const end = Math.min(wide, Math.round((l + w - from.left) * unit));
      if (start >= end) { continue; }
      const foot = Math.min(tall, Math.round((t + h - from.top) * unit));
      for (let j = Math.max(0, Math.round((t - from.top) * unit)); j < foot; j++) {
        this.on.fill(i + 1, j * wide + start, j * wide + end);
      }
    }
  }
  // Which side a point's window is on, if it is in one.
  side(s: number): number | undefined { return this.on[s] ? this.windows[this.on[s]! - 1]!.side : undefined; }
  // Whether the face of a wall over a floor, so far up it, of one, is a window; and its colour.
  inside(s: number, x: number, up: number): boolean {
    const n = this.on[s]!;
    if (n && this.windows[n - 1]!.tracery) { return this.great(n, x, (up - 0.06) / 0.9); }
    return n > 0 && (this.windows[n - 1]!.stained ? this.stained(x, n, [(up - 0.2) / 0.74, 1.05])
      : this.pane(x, n, (up - 0.3) / 0.6, Panes.night));
  }
  // The same of a window seen from without, so far down the face it is in.
  outside(s: number, x: number, down: number): boolean {
    const n = this.on[s]!;
    if (!n || this.windows[n - 1]!.side !== 1) { return false; }
    if (this.windows[n - 1]!.tracery) { return this.great(n, x, (0.9 - down) / 0.83); }
    return this.windows[n - 1]!.stained ? this.stained(x, n, [(0.78 - down) / 0.68, 1.12])
      : this.pane(x, n, (0.7 - down) / 0.52, Panes.lit);
  }
  // A window seen from above, where its wall is cut: the glass down the middle of the wall, between its two sills.
  above(s: number): void {
    const { unit, wide, from, wall: { thick } } = this.sheet,
      { at, side, stained } = this.windows[this.on[s]! - 1]!;
    const [x, y] = [(s % wide + 0.5) / unit + from.left - at[0],
      (Math.floor(s / wide) + 0.5) / unit + from.top - at[1]];
    const [off, along] = side % 2 ? [y, x] : [x, y], far = Math.abs(Math.abs(off) / thick - 0.5);
    const { glass } = Panes, light = along < 0 ? 0 : 1;
    this.set(far >= 0.2 ? Panes.pale : stained ? glass[Panes.coloured(this.on[s]! - 1, light)]! : Panes.night,
      far < 0.2 ? 1 : 0.72);
  }
  // Panes with their bars, in a frame of stone. up: how far up the window, of one.
  private pane(x: number, which: number, up: number, colour: Colour): boolean {
    const { wide } = this.windows[which - 1]!, bar = Math.max(0.045, 0.6 / this.sheet.unit / wide),
      u = this.along(x, which);
    if (up < -0.08 || up > 1.1 || u < 0 || u > 1) { return false; }
    this.glows = false;
    if (up < 0 || up > 1 || u < 0.1 || u > 0.9) { this.set(Panes.pale, 0.92); return true; }
    this.glows = true;
    if (Math.abs(u - 0.5) < bar || Math.abs(up - 0.62) < bar) { this.set(colour, 0.42); return true; }
    this.set(colour, 0.78 + 0.34 * up);
    return true;
  }
  // Two lights with pointed heads, side by side, each of one colour, with a round of gold in it and lead between.
  private stained(x: number, which: number, [up, bright]: readonly [number, number]): boolean {
    const u = this.along(x, which), v = u * 2 % 1, half = Math.abs(v - 0.5) * 2,
      head = up > 0.62 ? (up - 0.62) / 0.42 : 0;
    if (up < -0.08 || up > 1.08 || u < 0 || u > 1) { return false; }
    this.glows = false;
    if (up < 0 || half > 0.84 - head * head * 0.84) { this.set(Panes.pale, 0.9); return true; }
    this.glows = true;
    const { glass } = Panes, round = Math.hypot((v - 0.5) * 1.1, (up - 0.52) * 1.5), lead = up * 4 % 1 < 0.16;
    this.set(round < 0.3 ? Panes.gold : glass[Panes.coloured(which - 1, u < 0.5 ? 0 : 1)]!,
      bright * (lead && round >= 0.3 ? 0.55 : 0.95 + 0.25 * up));
    return true;
  }
  private great(n: number, x: number, up: number): boolean {
    const u = this.along(x, n);
    if (u < 0 || u > 1 || up < -0.05 || up > 1.04) { return false; }
    const pattern = this.windows[n - 1]!.tracery!;
    this.glows = false;
    if (pattern === 'rose') {
      const r = 2 * Math.hypot(u - 0.5, up - 0.5);
      if (r > 1) { return false; }
      if (r > 0.88) {
        const rim = r < 0.92 ? 0.32 : r > 0.98 ? 0.52 : 0.94 + 0.56 * (up - u);
        this.set(Panes.pale, rim);
        return true;
      }
    } else {
      const i = Math.floor(u * 3), v = up / (i === 1 ? 1 : 0.8);
      const edge = Math.abs(u * 3 - i - 0.5) * 2 + Math.max(0, v - 0.67) ** 1.6 * 5.8;
      if (up < 0) { this.set(Panes.pale, up > -0.026 ? 1.1 : 0.45); return true; }
      if (edge > 1.1) { return false; }
      if (edge > 0.87) { this.set(Panes.pale, edge < 0.94 ? 0.38 : 0.86); return true; }
    }
    return this.jewels(n, u, up);
  }
  private jewels(n: number, u: number, v: number): boolean {
    const { wide, tracery } = this.windows[n - 1]!, across = this.sheet.unit * wide;
    const d = 0.24 / across, fine = across > 76;
    let seen = 0;
    this.rgb.fill(0);
    for (let j = 0; j < 4; j++) {
      const k = Tracery.pane(tracery!, u + (j % 2 ? d : -d), v + (j < 2 ? d : -d), fine);
      if (k < 0) { continue; }
      const c = Tracery.colours[k]!;
      this.rgb[0]! += c[0]; this.rgb[1]! += c[1]; this.rgb[2]! += c[2]; seen++;
    }
    if (!seen) { return false; }
    this.glows = true;
    // Ripple in the glass is fixed to the pane as the plan turns.
    const wave = Math.sin(38 * u + Math.sin(43 * v)) * Math.sin(55 * v + 9 * u);
    const light = (0.94 + 0.17 * v + 0.14 * wave + 0.046 * Math.sin(173 * u - 116 * v)) / seen;
    for (let j = 0; j < 3; j++) { this.rgb[j]! *= light; }
    return true;
  }
  private along(x: number, which: number): number {
    const { unit, from } = this.sheet, { at, wide } = this.windows[which - 1]!;
    return ((x + 0.5) / unit + from.left - at[0]) / wide + 0.5;
  }
  private set(colour: Colour, by: number): void {
    this.rgb[0] = colour[0] * by; this.rgb[1] = colour[1] * by; this.rgb[2] = colour[2] * by;
  }
}
