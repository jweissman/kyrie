import type { PlanWindow, Point } from '../../plan-types';
import type { Brush } from '../brush';
import { Coarse } from '../coarse';
import { Field } from '../field';
import { Power } from '../power';
import { Shade } from '../shade';
import type { Sheet } from '../sheet';
import { Bay } from './bay';
import { Drawn, type Rgb } from './drawn';
import { Panel } from './panel';

interface Lit { panel: Panel; window: PlanWindow; x: number; y: number }

// A room that is lit by its windows. It is dark, and cool; the sun comes in by the glass at its back and at its left,
// and its light is added to what is there. It is clear by the wall, and runs together as it goes, the sun being broad;
// whatever stands in it cuts it; and a little goes up again from the floor onto all that is near.
export class GlassLight {
  // How much of the light that is everywhere comes into it, and of what colour that is.
  private static readonly dim = [0.088, 0.1, 0.13] as const;
  private static readonly strong = 4.6;
  // How much of the glass is still seen with no sun behind it.
  static readonly still = 0.16;
  // How much of the company's lantern is seen by day, so that the room stays dark about whoever walks in it.
  readonly shaded = 0.36;
  private static readonly reach = [0.02, 0.06, 0.13, 0.25, 0.42];
  // For each window the glass of it as it is seen, by its place among the plan's.
  readonly seen = new Map<number, { bay: Bay; panel: Panel }>();
  // The row in hand: how much of each point is in such a room; the light on its floor, and what comes up from it.
  readonly mask: Float32Array;
  readonly pool: readonly Float32Array[];
  readonly round: readonly Float32Array[];
  // The light of the sky in it, red, green and blue, as light is.
  readonly air: readonly number[];
  // The first row of the picture that is in such a room, and the one after the last.
  private readonly span: Point;
  // How many points of glass were drawn for it, and how many points of the floor its rays were followed to.
  readonly work = { cuts: 0, rays: 0 };
  private readonly rows: readonly Coarse[];
  private readonly lit: Lit[] = [];
  // How high over the floor the rays pass that were stopped by what stands before a point, in squares.
  private readonly over: Field;
  // A place in the panel in hand: one pair for all the millions that are looked at, and not one for each.
  private readonly onto: [number, number] = [0, 0];
  private constructor(private readonly sheet: Sheet, things: Brush, windows: readonly PlanWindow[]) {
    const { unit, wide, from: { across, down } } = sheet;
    // Its light on the floor is worked out at a quarter of the points, or fewer, and read smoothly between them.
    const fine = Math.min(16, Math.max(8, Math.floor(unit / 2.4)));
    this.hang(windows); this.air = sheet.stone.air.map((a, k) => Power.up.of(a) * GlassLight.dim[k]!);
    this.over = this.passed(things);
    const own = this.rooms(windows), pool = [0, 1, 2].map(() => new Field(across * fine, down * fine));
    this.fill(pool, fine);
    const first = own.at.findIndex(v => v > 0.001), last = own.at.findLastIndex(v => v > 0.001);
    this.span = [(Math.floor(first / own.wide) - 2) * unit / 4, (Math.floor(last / own.wide) + 3) * unit / 4];
    const round = pool.map(f => f.small(fine / 4, across * 4, down * 4).blurred(5.2));
    this.rows = [...pool.map(f => new Coarse(f, unit / fine, wide)),
      ...[...round, own].map(f => new Coarse(f, unit / 4, wide))];
    const row = this.rows.map(r => r.row);
    this.pool = row.slice(0, 3); this.round = row.slice(3, 6); this.mask = row[6]!;
  }
  // Each window of coloured glass, drawn once: as it is seen, and as its light goes.
  private hang(windows: readonly PlanWindow[]): void {
    const { sheet: { unit, from: { left, top, across, down } } } = this, counts = { great: 0, rose: 0, low: 0 };
    for (const [i, window] of windows.entries()) {
      const { stained, tracery, side, wide, at } = window;
      if (!stained) { continue; }
      // A window that the sun does not come by is not drawn, but counted: none is the same as another.
      const bay = Bay.of(window, window.glazing ? 0 : counts[tracery === 'rose' ? 'rose' : tracery ? 'great' : 'low']++);
      if (side < 2) { continue; }
      // Include the full reach of a beam entering this tile from a window just off it.
      if (at[0] < left - 9 || at[0] > left + across + 3 || at[1] < top - 12 || at[1] > top + down + 3) { continue; }
      // As finely as it is seen, and no more; and what only lights the floor, and is not seen, but roughly.
      const fine = Math.min(236, Math.max(48, side === 3 ? 2.6 * unit : 0));
      const drawn = bay.openings.map(o => new Drawn(o, Math.round(fine * o.wide), !window.glazing));
      this.work.cuts += drawn.reduce((sum, d) => sum + d.rows * d.wide, 0);
      const size = [wide / 2, tracery || window.glazing ? 2.7 : 1.1] as const;
      if (side === 3) { this.seen.set(i, { bay, panel: new Panel(drawn, size, unit, [0.014, 0.16]) }); }
      const sharp = window.glazing === 'shutters' || window.glazing === 'lattice';
      const reach = sharp ? [0.01, 0.026, 0.034, 0.046, 0.08] : GlassLight.reach;
      const panel = new Panel(drawn, size, sharp ? 40 : 20, reach);
      this.lit.push({ panel, window, x: at[0] - left, y: at[1] - top });
    }
  }
  static of(sheet: Sheet, things: Brush): GlassLight | undefined {
    const windows = sheet.plan.shapes?.windows ?? [];
    return windows.some(w => w.stained) ? new GlassLight(sheet, things, windows) : undefined;
  }
  // Where the rooms are, and their walls, four points to a square.
  private rooms(windows: readonly PlanWindow[]): Field {
    const { plan: { rooms, width }, from: { left, top, across, down } } = this.sheet;
    const out = new Field(across * 4, down * 4);
    // A workroom keeps more of its ordinary light than a chapel. The darkest room wins in shared stone.
    const shade = new Map<string, number>();
    for (const { stained, room, glazing } of windows) {
      if (!stained) { continue; }
      shade.set(room, !glazing ? 1 : glazing === 'astrolabe' ? 0.82 : glazing === 'lattice' ? 0.75 : 0.64);
    }
    for (const { id, squares } of rooms) {
      const dim = shade.get(id);
      if (!dim) { continue; }
      for (const s of squares) {
        const x = (s % width - left) * 4, y = (Math.floor(s / width) - top) * 4;
        for (let j = Math.max(0, y - 3); j < Math.min(out.tall, y + 7); j++) {
          for (let i = Math.max(0, x - 4); i < Math.min(out.wide, x + 8); i++) {
            const p = j * out.wide + i;
            out.at[p] = Math.max(dim, out.at[p]!);
          }
        }
      }
    }
    return out.blurred(1.2);
  }
  private passed(things: Brush): Field {
    const { sheet: { unit, wide, from: { across, down } } } = this, { falls, aside } = Shade;
    const q = 8, by = unit / q, out = new Field(across * q, down * q);
    let last = new Float32Array(out.wide), now = new Float32Array(out.wide);
    for (let y = 0; y < out.tall; y++) {
      for (let x = 0; x < out.wide; x++) {
        const before = x ? last[x - 1]! * aside + last[x]! * (1 - aside) : 0, past = Math.max(0, before - falls / q);
        const s = Math.floor((y + 0.5) * by) * wide + Math.floor((x + 0.5) * by);
        out.at[y * out.wide + x] = past;
        // A carved surface stores its colour on the projected face. Its height is still here at the foot.
        now[x] = Math.max(past, things.high[s]! / unit);
      }
      [last, now] = [now, last];
    }
    return out;
  }
  private fill(pool: readonly Field[], fine: number): void {
    const { from: { across, down } } = this.sheet, rgb: Rgb = [0, 0, 0], wide = across * fine;
    const at: [number, number] = [0, 0];
    for (const { window: { wide: w, side }, x, y } of this.lit) {
      // Only so far as its rays go.
      const long = 3.1 / Shade.falls, half = w / 2 + 0.5, back = side === 3;
      const left = back ? x - half : x, right = Math.min(across, x + half + long * Shade.aside);
      const top = back ? y : y - half, foot = Math.min(down, y + long + (back ? 0 : half));
      for (let j = Math.max(0, Math.floor(top * fine)); j < foot * fine; j++) {
        for (let i = Math.max(0, Math.floor(left * fine)); i < right * fine; i++) {
          const s = j * wide + i;
          if (pool[0]!.at[s]! + pool[1]!.at[s]! + pool[2]!.at[s]! > 0) { continue; }
          rgb.fill(0); this.work.rays++; at[0] = (i + 0.5) / fine; at[1] = (j + 0.5) / fine;
          this.fallen(at, 0, rgb);
          GlassLight.fuller(rgb);
          for (let k = 0; k < 3; k++) { pool[k]!.at[s] = rgb[k]!; }
        }
      }
    }
  }
  // The light of every window at a point of the picture, in squares, so high over the floor; added to out.
  // more: how much softer it is than on a floor.
  fallen([x, y]: Point, high: number, out: Rgb, more = 0): void {
    const { onto } = this, { strong } = GlassLight, { falls } = Shade, past = this.stopped(x * 8 - 0.5, y * 8 - 0.5);
    const open = 1 - Math.min(1, Math.max(0, (past - high - 0.02) * 4));
    if (open <= 0) { return; }
    for (const { panel, window: { side }, x: wx, y: wy } of this.lit) {
      const far = side === 3 ? y - wy : (x - wx) / Shade.aside;
      if (far < 0) { continue; }
      const along = side === 3 ? x - wx - far * Shade.aside : y - wy - far, step = Math.min(4, 0.2 + far * 0.72 + more);
      onto[0] = side === 3 ? along : -along; onto[1] = far * falls + high;
      panel.read(onto, step, out, open * strong * (1 - 0.045 * far));
    }
  }
  // How high the rays pass there that come over whatever stands before it.
  private stopped(x: number, y: number): number {
    const { at, wide: w, tall } = this.over;
    const u = Math.min(w - 1.01, Math.max(0, x)), v = Math.min(tall - 1.01, Math.max(0, y));
    const i = Math.floor(u), j = Math.floor(v), s = j * w + i, p = u - i, q = v - j;
    return (at[s]! * (1 - p) + at[s + 1]! * p) * (1 - q) + (at[s + w]! * (1 - p) + at[s + w + 1]! * p) * q;
  }
  // Where many cuts run together their light goes pale: as much of what is common to all three is taken off again.
  static fuller(rgb: Rgb): void {
    const least = Math.min(rgb[0], rgb[1], rgb[2]) * 0.6;
    rgb[0] = (rgb[0] - least) * 1.1; rgb[1] -= least; rgb[2] = (rgb[2] - least) * 1.45;
  }
  // The row in hand; and whether any of it is in such a room.
  read(y: number): boolean {
    const within = y >= this.span[0] && y < this.span[1];
    if (within) { for (const row of this.rows) { row.read(y); } } else { this.mask.fill(0); }
    return within;
  }
  // As a screen shows it: strong light is held back.
  static screen(light: number): number { return Math.max(0, 1 - Math.exp(-light * 1.35)) ** (1 / 2.2); }
  // The light on a point, red, green or blue: what comes of the sky and the sun, as light is; and the fire on it, as a
  // screen says it, in which the whole comes back.
  static sum(day: number, fire: number): number {
    return Power.down.of(Math.max(0, day) + (fire > 0 ? Power.flame.of(fire) * 0.8 : 0));
  }
}
