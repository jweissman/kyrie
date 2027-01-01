import type { Box, Effect, Point, Shape, Substance, View } from './effect-types';
import { shapes } from './shapes';
import { substances } from './substances';

// A substance of an effect, as it is at a time: two numbers of its own, how far up its grain has gone, and its size to
// that of the effect.
export interface Layer { name: string; what: Substance; own: Point; up: number; broad: number }
// One picture to be made: what of, and where it goes. within is in the effect's sizes about its
// middle, up being more; on is in the canvas's points.
export interface Cell { of: Effect; shape: Shape; layers: Layer[]; within: Box; on: Box; lights?: true }

// What is to be drawn of so many effects in a view at a time: a function of these alone, with nothing kept between.
export class EffectPlan {
  // A grain's whole way round (the shader's grid of 64, times the hundred that its smallest steps are counted in).
  private static readonly round = 6400;
  // The pictures of what is in view: for each effect its smoke, or whatever else has no edge, behind the rest; and
  // the rest of it, in one. clear: with nothing behind it.
  static cells(effects: readonly Effect[], view: View, seconds: number, clear = false): Cell[] {
    return effects.flatMap(of => {
      if (of.shape === 'none' || !EffectPlan.sees(view, of.at, EffectPlan.far(of))) { return []; }
      const layers = EffectPlan.layers(of, seconds).filter(l => of.size * view.scale >= (l.what.least ?? 0));
      return (clear ? [false] : [true, false]).flatMap(soft => {
        const those = layers.filter(l => EffectPlan.soft(l.what) === soft);
        return those.length ? EffectPlan.cell(of, those, view) ?? [] : [];
      });
    });
  }
  // The light of each upon the floor, a square about it.
  static lights(effects: readonly Effect[], view: View, seconds: number): Cell[] {
    return effects.flatMap(of => {
      if (!EffectPlan.sees(view, of.at, EffectPlan.reaches(of))) { return []; }
      const lit = EffectPlan.layers(of, seconds).filter(l => l.what.light);
      return lit.flatMap(l => {
        const r = EffectPlan.reaches(of) / of.size, within: Box = [-r, -r, r, r];
        const layers = [{ ...l, broad: r }], cell = { of, shape: EffectPlan.shape(of), layers, within };
        return EffectPlan.placed({ ...cell, lights: true }, view) ?? [];
      });
    });
  }
  // Whether anything is in view of whatever goes so far about a place. Asked of every fire in a hall before any more is
  // worked out of it.
  private static sees({ x, y, scale, wide, tall }: View, at: Point, far: number): boolean {
    const [px, py, by] = [x + at[0] * scale, y + at[1] * scale, far * scale];
    return px + by > 0 && py + by > 0 && px - by < wide && py - by < tall;
  }
  // How far anything of an effect goes from the place it is at, known for as long as the effect is the same one.
  private static readonly fars = new WeakMap<Effect, number>();
  private static far(of: Effect): number {
    const known = EffectPlan.fars.get(of);
    if (known !== undefined) { return known; }
    const [l, t, r, b] = EffectPlan.reach(of), { at: [x, y] } = of;
    const far = Math.max(x - l, y - t, r - x, b - y);
    EffectPlan.fars.set(of, far);
    return far;
  }
  // How far the light of an effect goes, in squares.
  static reaches({ substance, size, reach }: Effect): number {
    return reach ?? (substances[substance]!.light?.reach ?? 0) * Math.sqrt(size);
  }
  // How far an effect reaches, in squares of the floor, all that is seen with it.
  static reach(of: Effect): Box {
    const [l, d, r, u] = EffectPlan.about(of, EffectPlan.layers(of, 0)), { at: [x, floor], size, high = 0 } = of;
    const y = floor - high;
    return [x + size * l, y - size * u, x + size * r, y - size * d];
  }
  static lies({ substance }: Effect): boolean { return !!substances[substance]!.lies; }
  // Two numbers of a key's own, from 0 to 64.
  static own(key: string): Point {
    const { owns } = EffectPlan, known = owns.get(key);
    if (known) { return known; }
    if (owns.size > 1000) { owns.clear(); }
    const own = EffectPlan.drawn(key);
    owns.set(key, own);
    return own;
  }
  private static readonly owns = new Map<string, Point>();
  private static drawn(key: string): Point {
    let n = 2166136261;
    for (const c of key) { n = Math.imul(n ^ c.codePointAt(0)!, 16777619); }
    n = Math.imul(n ^ n >>> 15, 2246822507) >>> 0;
    return [n % 6400 / 100, Math.floor(n / 6400) % 6400 / 100];
  }
  // How far up a grain has gone at a time.
  static up(seconds: number, speed: number): number { return seconds * speed % EffectPlan.round; }
  // A substance and those seen with it, the furthest from the eye first.
  private static layers({ key, substance }: Effect, seconds: number): Layer[] {
    const { behind = [], before = [] } = substances[substance]!;
    return [...behind, substance, ...before].map(name => {
      const what = substances[name]!, up = EffectPlan.up(seconds, what.grain.speed);
      return { name, what, up, own: EffectPlan.own(`${key}/${name}`), broad: name === substance ? 1 : what.broad ?? 1 };
    });
  }
  static soft({ hides, grain }: Substance): boolean { return hides === 1 && !grain.sharp; }
  private static cell(of: Effect, layers: Layer[], view: View): Cell | undefined {
    const within = EffectPlan.about(of, layers);
    return EffectPlan.placed({ of, shape: EffectPlan.shape(of), layers, within }, view);
  }
  // Where a picture falls on the canvas, if any of it does.
  private static placed(cell: Omit<Cell, 'on'>, view: View): Cell | undefined {
    const { of: { at, size, high = 0 }, within: [l, d, r, u], lights } = cell, points = size * view.scale;
    const [x, y] = [view.x + at[0] * view.scale, view.y + (at[1] - (lights ? 0 : high)) * view.scale];
    const on: Box = [x + l * points, y - u * points, x + r * points, y - d * points];
    return on[2] > 0 && on[3] > 0 && on[0] < view.wide && on[1] < view.tall ? { ...cell, on } : undefined;
  }
  private static shape({ shape, long }: Effect): Shape {
    const own = shapes[shape]!;
    return long === undefined ? own : own.hollow ? { ...own, hollow: long } : { ...own, long };
  }
  // How far so many layers go about the effect's middle, in its sizes.
  private static about(of: Effect, layers: readonly Layer[]): Box {
    const shape = EffectPlan.shape(of), { toward = 0 } = of;
    const all = layers.map(({ what, broad }) => EffectPlan.within(what, shape, toward).map(n => n * broad));
    const far = ([0, 1, 2, 3] as const).map(i => Math[i < 2 ? 'min' : 'max'](...all.map(b => b[i]!)));
    return far as unknown as Box;
  }
  private static within({ rises, widens, sways, grain: { ragged } }: Substance, shape: Shape, toward: number): Box {
    const { long, from, to, flat, hollow = 0 } = shape, wide = hollow + Math.max(from, to);
    const [x, y] = [Math.cos(toward) * long, Math.sin(toward) * long];
    const more = (1 + 0.6 * ragged) * Math.max(1, widens) * wide + sways, down = wide * flat * (1 + 0.5 * ragged);
    const up = rises * 1.25 + (1 + 0.4 * ragged) * wide * flat;
    return [Math.min(0, x) - more, Math.min(0, y) - down, Math.max(0, x) + more, Math.max(0, y) + up];
  }
}
