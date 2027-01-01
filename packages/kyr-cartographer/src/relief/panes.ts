import type { PlanWindow, Point } from '../plan-types';
import type { Colour } from './brush';
import { Bay } from './glass/bay';
import type { Sheet } from './sheet';

// The windows of a building in its walls: the night in them from within, and its own light from without. Of one that is
// stained, where it is and how it looks from without and from above; what it shows within is its own (glass/).
export class Panes {
  private static readonly pale: Colour = [208, 196, 172];
  private static readonly night: Colour = [84, 112, 158];
  private static readonly lit: Colour = [246, 188, 104];
  // Coloured glass that no light comes through, and its leads.
  private static readonly still: Colour = [44, 54, 70];
  private static readonly came: Colour = [22, 24, 30];
  private readonly bays: Bay[] = [];
  readonly rgb = new Float32Array(3);
  // Whether what was asked for last shines of itself.
  glows = false;
  // Which window each point of a wall is in, one more than its place among them.
  private readonly on: Uint16Array;
  // And of those of coloured glass, so far about it as its light goes over the wall.
  private readonly near: Uint16Array;
  private readonly windows: readonly PlanWindow[];
  constructor(private readonly sheet: Sheet) {
    const { plan, wide, tall } = sheet;
    this.windows = plan.shapes?.windows ?? []; this.on = new Uint16Array(wide * tall);
    this.near = new Uint16Array(wide * tall);
    for (const [i, window] of this.windows.entries()) { this.lay(i, window); }
  }
  private lay(i: number, { at: [x, y], side, wide: across, stained }: PlanWindow): void {
    const { wide, tall, unit, from, wall } = this.sheet, along = side % 2;
    const deep = wall.thick + 0.12, half = across / 2, near = side < 2 ? -0.02 : -deep;
    const [l, t, w, h] = along ? [x - half, y + near, across, deep] : [x + near, y - half, deep, across];
    const start = Math.max(0, Math.round((l - from.left) * unit));
    const end = Math.min(wide, Math.round((l + w - from.left) * unit)), by = Math.round(0.85 * unit);
    if (start >= end) { return; }
    const foot = Math.min(tall, Math.round((t + h - from.top) * unit));
    for (let j = Math.max(0, Math.round((t - from.top) * unit)) * wide; j < foot * wide; j += wide) {
      if (!stained) { this.on.fill(i + 1, j + start, j + end); continue; }
      if (!along) { this.near.fill(i + 1, j + start, j + end); continue; }
      // Where two are near each other, each has its half of what is between them.
      for (let q = Math.max(0, start - by); q < Math.min(wide, end + by); q++) {
        const was = this.near[j + q]!, here = (q + 0.5) / unit + from.left;
        if (!was || Math.abs(here - this.windows[was - 1]!.at[0]) > Math.abs(here - x)) { this.near[j + q] = i + 1; }
      }
    }
  }
  // Whether the wall at a point has coloured glass in it, or beside it.
  jewelled(s: number): boolean { return this.near[s]! > 0; }
  // Which window that is, and how far along from the middle of it, in squares.
  place(s: number, x: number): { on: number; along: number } {
    const on = this.near[s]! - 1, { unit, from } = this.sheet;
    return { on, along: (x + 0.5) / unit + from.left - this.windows[on]!.at[0] };
  }
  // Dark glass: by day no light comes out by it, and the sky lies on it a little. Whether a point of a wall's outer
  // face is in such a window, and its colour; z: how high up that face, of so many squares.
  dark(s: number, x: number, [z, high]: readonly [number, number]): boolean {
    const { on, along } = this.place(s, x), { unit } = this.sheet, bay = this.bay(on);
    if (this.windows[on]!.glazing) { return this.casement(bay, along, z / high); }
    const into = bay.openings.reduce((most, o) => Math.max(most, Bay.low(o, along, [z, high])), -9);
    if (into < -0.07) { return false; }
    if (into < 0) { this.set(Panes.pale, 0.2 + 0.16 * Math.min(1, Math.max(0, z / high))); return true; }
    const line = Math.max(0.02, 0.5 / unit);
    const lead = into < line || [along + z, along - z].some(d => Math.abs(((d + 9) * 5) % 1 - 0.5) / 5 < line / 2);
    const sky = Math.max(0, 0.25 + 0.75 * z / high - 0.5 * Math.abs(along - bay.by(along).at + 0.1));
    this.set(lead ? Panes.came : Panes.still, 0.4 + 0.9 * sky);
    return true;
  }
  // From the outer foot of the wall the opening is foreshortened. Reverse the panel to see its back.
  private casement(bay: Bay, along: number, up: number): boolean {
    const o = bay.by(-along), y = (up - 0.13) / 0.74 * (o.shape?.high ?? 1);
    const edge = Bay.within(o, -along, o.sill + y * o.wide);
    if (edge < -0.085) { return false; }
    if (edge <= 0) { this.set(Panes.pale, 0.25 + 0.18 * up); return true; }
    const { light: [r, g, b] } = o.shows.at((-along - o.at) / o.wide, y);
    this.set([35 + r * 45, 45 + g * 56, 59 + b * 68], 0.38 + 0.72 * up);
    return true;
  }
  private bay(on: number): Bay { return this.bays[on] ??= Bay.of(this.windows[on]!, on); }
  // The same glass where the wall is cut: a thin line of it at the foot of its opening. Whether a point is in that.
  cut(s: number): boolean {
    const { on } = this.place(s, 0), { at, side } = this.windows[on]!, [off, along] = this.across(s, at, side);
    const far = Math.abs(Math.abs(off) / this.sheet.wall.thick - 0.5);
    const into = this.bay(on).openings.reduce((most, o) => Math.max(most, o.wide / 2 - Math.abs(along - o.at)), -9);
    if (side === 3 || into + 0.35 * (far - 0.1) < 0) { return false; }
    this.set(far < 0.08 ? Panes.still : Panes.pale, far < 0.08 ? 1 : 0.24 + 0.1 * far);
    return true;
  }
  // How far a point is from the middle of a window, over its wall and along it.
  private across(s: number, at: Point, side: number): Point {
    const { unit, wide, from } = this.sheet, x = (s % wide + 0.5) / unit + from.left - at[0];
    const y = (Math.floor(s / wide) + 0.5) / unit + from.top - at[1];
    return side % 2 ? [y, x] : [x, y];
  }
  // Which side a point's window is on, if it is in one.
  side(s: number): number | undefined { return this.on[s] ? this.windows[this.on[s]! - 1]!.side : undefined; }
  // Whether the face of a wall over a floor, so far up it, of one, is a window; and its colour.
  inside(s: number, x: number, up: number): boolean {
    return this.on[s]! > 0 && this.pane(x, this.on[s]!, (up - 0.3) / 0.6, Panes.night);
  }
  // The same of a window seen from without, so far down the face it is in.
  outside(s: number, x: number, down: number): boolean {
    return this.side(s) === 1 && this.pane(x, this.on[s]!, (0.7 - down) / 0.52, Panes.lit);
  }
  // A window seen from above, where its wall is cut: the glass down the middle of the wall, between its two sills.
  above(s: number): void {
    const { at, side } = this.windows[this.on[s]! - 1]!, [off] = this.across(s, at, side);
    const far = Math.abs(Math.abs(off) / this.sheet.wall.thick - 0.5);
    this.set(far >= 0.2 ? Panes.pale : Panes.night, far < 0.2 ? 1 : 0.72);
  }
  // Panes with their bars, in a frame of stone. up: how far up the window, of one.
  private pane(x: number, which: number, up: number, colour: Colour): boolean {
    const { wide } = this.windows[which - 1]!, bar = Math.max(0.045, 0.6 / this.sheet.unit / wide),
      u = this.along(x, which);
    if (up < -0.08 || up > 1.1 || u < 0 || u > 1) { return false; }
    this.glows = false;
    const d = Math.abs(2 * u - 1), arch = Math.hypot(d, Math.max(0, up - 0.52) * 1.8);
    if (arch > 1 && up > 0.52) { return false; }
    if (up < 0 || arch > 0.8) {
      const key = up > 0.9 && d < 0.16;
      this.set(Panes.pale, key || up < 0 ? 1 : arch < 0.88 ? 0.46 : 0.82);
      return true;
    }
    if (d < bar * 1.35 || Math.abs(up - 0.55) < bar * 0.6) { this.set(Panes.came, 1.18); return true; }
    this.glows = true;
    const diamond = this.sheet.unit >= 24 && (this.lead(u * 5 + up * 3) || this.lead(u * 5 - up * 3));
    this.set(colour, diamond ? 0.53 : 0.86 + 0.38 * up);
    return true;
  }
  private lead(v: number): boolean { return Math.abs(v - Math.round(v)) < 0.055; }
  private along(x: number, which: number): number {
    const { unit, from } = this.sheet, { at, wide } = this.windows[which - 1]!;
    return ((x + 0.5) / unit + from.left - at[0]) / wide + 0.5;
  }
  private set(colour: Colour, by: number): void {
    this.rgb[0] = colour[0] * by; this.rgb[1] = colour[1] * by; this.rgb[2] = colour[2] * by;
  }
}
