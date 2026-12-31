import type { PlanWindow } from '../plan-types';
import type { Colour } from './brush';
import type { Sheet } from './sheet';

// How the walls of a house that is lived in look: panelled and papered in its best rooms, limewashed where the work is
// done, with windows in them, whose panes are the night from within and the light of the house from without.
export class HouseWalls {
  static readonly best: ReadonlySet<string> = new Set(['hall', 'books', 'leader']);
  private static readonly papers: readonly Colour[] = [[150, 74, 66], [84, 118, 122], [136, 88, 108], [92, 118, 86],
    [112, 98, 142], [170, 130, 72], [84, 104, 150]];
  private static readonly lime: Colour = [196, 184, 162];
  private static readonly wood: Colour = [112, 74, 47];
  private static readonly pale: Colour = [208, 196, 172];
  private static readonly night: Colour = [84, 112, 158];
  private static readonly lit: Colour = [246, 188, 104];
  readonly rgb = new Float32Array(3);
  // Whether what was asked for last shines of itself.
  glows = false;
  // Which window each point of a wall is in, one more than its place among them; and which paper each room has.
  private readonly on: Uint16Array;
  private readonly windows: readonly PlanWindow[];
  private readonly papers = new Map<number, number>();
  constructor(private readonly sheet: Sheet) {
    const { plan, wide, tall, unit, from, wall } = sheet;
    this.windows = plan.shapes?.windows ?? []; this.on = new Uint16Array(wide * tall);
    for (const [i, { at: [x, y], side, wide: across }] of this.windows.entries()) {
      const deep = wall.thick + 0.12, half = across / 2, near = side < 2 ? -0.02 : -deep;
      const [l, t, w, h] = side % 2 ? [x - half, y + near, across, deep] : [x + near, y - half, deep, across];
      for (let j = Math.round((t - from.top) * unit); j < Math.round((t + h - from.top) * unit); j++) {
        const row = j * wide;
        this.on.fill(i + 1, row + Math.round((l - from.left) * unit), row + Math.round((l + w - from.left) * unit));
      }
    }
    for (const { squares, use } of plan.rooms) {
      if (!HouseWalls.best.has(use)) { continue; }
      const own = new Set(squares), under = (plan.shapes?.marks ?? []).filter(m => m.lies === 'carpet')
        .find(m => own.has(Math.floor(m.at[0]![1] + 0.5) * plan.width + Math.floor(m.at[0]![0] + 0.5)));
      for (const s of squares) { this.papers.set(s, under ? under.tone ?? 0 : 5); }
    }
  }
  // Which side a point's window is on, if it is in one.
  side(s: number): number | undefined { return this.on[s] ? this.windows[this.on[s]! - 1]!.side : undefined; }
  // The colour of the face of a wall over a floor, so far up it, of one.
  inside(s: number, x: number, up: number): void {
    const { sheet: { unit, wide }, on } = this, { papers, lime, wood, pale } = HouseWalls;
    this.glows = false;
    if (on[s] && this.pane(x, on[s]!, (up - 0.3) / 0.6, HouseWalls.night)) { return; }
    const below = Math.floor(Math.floor(s / wide) / unit + 0.3);
    const paper = this.papers.get(this.sheet.square(Math.floor(x / unit), below));
    if (up > 0.93) { this.set(pale, 0.95); return; }
    if (paper === undefined) { this.set(lime, up < 0.09 ? 0.5 : up < 0.36 ? 0.8 : up < 0.4 ? 0.62 : 0.94); return; }
    const stile = (x / unit) % 0.8;
    if (up < 0.44) {
      const panel = stile > 0.14 && stile < 0.74 && up > 0.12 && up < 0.35;
      this.set(wood, up > 0.4 ? 1.45 : up < 0.06 ? 0.7 : !panel ? 1.12 : stile < 0.19 || up > 0.31 ? 0.66 : 0.94);
    } else { this.set(papers[paper % papers.length]!, (x / unit) % 0.4 < 0.2 ? 1 : 0.88); }
  }
  // The same of a window seen from without, so far down the face it is in; whether there is one there.
  outside(s: number, x: number, down: number): boolean {
    return this.on[s]! > 0 && this.windows[this.on[s]! - 1]!.side === 1
      && this.pane(x, this.on[s]!, (0.7 - down) / 0.52, HouseWalls.lit);
  }
  // A window seen from above, where its wall is cut: the glass down the middle of the wall, between its two sills.
  above(s: number): void {
    const { unit, wide, from, wall: { thick } } = this.sheet, { at, side } = this.windows[this.on[s]! - 1]!;
    const off = side % 2 ? (Math.floor(s / wide) + 0.5) / unit + from.top - at[1]
      : (s % wide + 0.5) / unit + from.left - at[0];
    const far = Math.abs(Math.abs(off) / thick - 0.5);
    this.set(far < 0.2 ? HouseWalls.night : HouseWalls.pale, far < 0.2 ? 1 : 0.72);
  }
  // Panes with their bars, in a frame of stone. up: how far up the window, of one.
  private pane(x: number, which: number, up: number, colour: Colour): boolean {
    const { unit, from } = this.sheet, { at, wide } = this.windows[which - 1]!;
    const bar = Math.max(0.045, 0.6 / unit / wide);
    const u = ((x + 0.5) / unit + from.left - at[0]) / wide + 0.5;
    if (up < -0.08 || up > 1.1 || u < 0 || u > 1) { return false; }
    this.glows = false;
    if (up < 0 || up > 1 || u < 0.1 || u > 0.9) { this.set(HouseWalls.pale, 0.92); return true; }
    this.glows = true;
    if (Math.abs(u - 0.5) < bar || Math.abs(up - 0.62) < bar) { this.set(colour, 0.42); return true; }
    this.set(colour, 0.78 + 0.34 * up);
    return true;
  }
  private set(colour: Colour, by: number): void {
    this.rgb[0] = colour[0] * by; this.rgb[1] = colour[1] * by; this.rgb[2] = colour[2] * by;
  }
}
