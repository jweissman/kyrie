import type { Box, Effect, Point, Shape, Substance, View } from './effect-types';
import { shapes } from './shapes';
import { FlameShape } from './spells/flame-shape';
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
    const out: Cell[] = [];
    for (const of of effects) {
      const far = EffectPlan.fars.get(of);
      if (of.shape === 'none' || far !== undefined && !EffectPlan.sees(view, of.at, far)) { continue; }
      const layers = EffectPlan.layers(of, seconds).filter(l => of.size * view.scale >= (l.what.least ?? 0));
      const soft = layers.filter(l => EffectPlan.soft(l.what));
      if (!clear && soft.length) { EffectPlan.cell(of, soft, view, out); }
      const rest = soft.length ? layers.filter(l => !EffectPlan.soft(l.what)) : layers;
      if (rest.length) { EffectPlan.cell(of, rest, view, out); }
    }
    return out;
  }
  // The light of each upon the floor, a square about it.
  static lights(effects: readonly Effect[], view: View, seconds: number): Cell[] {
    const out: Cell[] = [];
    for (const of of effects) {
      const reach = EffectPlan.reaches(of);
      if (reach <= 0 || !EffectPlan.sees(view, of.at, reach)) { continue; }
      const r = reach / of.size, within: Box = [-r, -r, r, r], shape = EffectPlan.shape(of);
      for (const { name, what, own, up } of EffectPlan.layers(of, seconds)) {
        if (!what.light) { continue; }
        EffectPlan.placed({ of, shape, layers: [{ name, what, own, up, broad: r }], within, lights: true }, view, out);
      }
    }
    return out;
  }
  // Whether anything is in view of whatever goes so far about a place. Asked of every fire in a hall before any more is
  // worked out of it.
  private static sees({ x, y, scale, wide, tall }: View, at: Point, far: number): boolean {
    const [px, py, by] = [x + at[0] * scale, y + at[1] * scale, far * scale];
    return px + by > 0 && py + by > 0 && px - by < wide && py - by < tall;
  }
  // How far anything of an effect goes from the place it is at, known from the first time it is seen for as long as the
  // effect is the same one.
  private static readonly fars = new WeakMap<Effect, number>();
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
    if (owns.size > 12000) { owns.clear(); }
    const own = EffectPlan.drawn(key);
    owns.set(key, own);
    return own;
  }
  private static readonly owns = new Map<string, Point>();
  // The same of a name that is asked for once, and is not to take the place of one that is asked for in every frame.
  static drawn(key: string): Point {
    let n = 2166136261;
    for (let i = 0; i < key.length; i++) { n = Math.imul(n ^ key.charCodeAt(i), 16777619); }
    n = Math.imul(n ^ n >>> 15, 2246822507) >>> 0;
    return [n % 6400 / 100, Math.floor(n / 6400) % 6400 / 100];
  }
  // How far up a grain has gone at a time.
  static up(seconds: number, speed: number): number { return seconds * speed % EffectPlan.round; }
  // A substance and those seen with it, the furthest from the eye first. What is so of each at any time is known from
  // the first time that it is asked for: there are hundreds of them to a frame.
  private static layers({ key, substance }: Effect, seconds: number): Layer[] {
    const those = EffectPlan.withs.get(substance) ?? EffectPlan.seen(substance), { keys } = EffectPlan;
    let owns = keys.get(key);
    if (owns?.of !== substance) {
      if (keys.size > 4000) { keys.clear(); }
      keys.set(key, owns = { of: substance, all: those.map(({ name }) => EffectPlan.own(`${key}/${name}`)) });
    }
    return those.map(({ name, what, broad }, i) =>
      ({ name, what, up: EffectPlan.up(seconds, what.grain.speed), own: owns.all[i]!, broad }));
  }
  private static readonly keys = new Map<string, { of: string; all: readonly Point[] }>();
  private static readonly withs = new Map<string, readonly Pick<Layer, 'name' | 'what' | 'broad'>[]>();
  private static seen(substance: string): readonly Pick<Layer, 'name' | 'what' | 'broad'>[] {
    const { behind = [], before = [] } = substances[substance]!;
    const all = [...behind, substance, ...before].map(name =>
      ({ name, what: substances[name]!, broad: name === substance ? 1 : substances[name]!.broad ?? 1 }));
    EffectPlan.withs.set(substance, all);
    return all;
  }
  static soft({ hides, grain }: Substance): boolean { return hides === 1 && !grain.sharp; }
  private static cell(of: Effect, layers: Layer[], view: View, out: Cell[]): void {
    const within = EffectPlan.about(of, layers), { size, high = 0 } = of, { fars } = EffectPlan;
    fars.set(of, Math.max(fars.get(of) ?? 0, size * Math.max(-within[0], -within[1], within[2], within[3]) + high));
    EffectPlan.placed({ of, shape: EffectPlan.shape(of), layers, within }, view, out);
  }
  // Where a picture falls on the canvas, if any of it does.
  private static placed(cell: Omit<Cell, 'on'>, view: View, out: Cell[]): void {
    const { of, within: [l, d, r, u], lights } = cell, { at, size, high = 0 } = of, points = size * view.scale;
    const x = view.x + at[0] * view.scale, y = view.y + (at[1] - (lights ? 0 : high)) * view.scale;
    const left = x + l * points, top = y - u * points, right = x + r * points, under = y - d * points;
    if (right <= 0 || under <= 0 || left >= view.wide || top >= view.tall) { return; }
    out.push(Object.assign(cell, { on: [left, top, right, under] as Box }));
  }
  private static shape({ shape, long }: Effect): Shape {
    const own = shapes[shape]!;
    return long === undefined ? own : own.hollow ? { ...own, hollow: long } : { ...own, long };
  }
  // How far so many layers go about the effect's middle, in its sizes.
  private static about(of: Effect, layers: readonly Layer[]): Box {
    const shape = EffectPlan.shape(of), { toward = 0 } = of, out: [number, number, number, number] = [0, 0, 0, 0];
    for (const { what, broad } of layers) {
      const all = what.flames?.map(f => FlameShape.within(f)) ?? [EffectPlan.within(what, shape, toward)];
      for (const [l, d, r, u] of all) {
        out[0] = Math.min(out[0], l * broad); out[1] = Math.min(out[1], d * broad);
        out[2] = Math.max(out[2], r * broad); out[3] = Math.max(out[3], u * broad);
      }
    }
    return out;
  }
  private static within({ rises, widens, sways, grain: { ragged } }: Substance, shape: Shape, toward: number): Box {
    const { long, from, to, flat, hollow = 0 } = shape, wide = hollow + Math.max(from, to);
    const [x, y] = [Math.cos(toward) * long, Math.sin(toward) * long];
    const more = (1 + 0.6 * ragged) * Math.max(1, widens) * wide + sways, down = wide * flat * (1 + 0.5 * ragged);
    const up = rises * 1.25 + (1 + 0.4 * ragged) * wide * flat;
    return [Math.min(0, x) - more, Math.min(0, y) - down, Math.max(0, x) + more, Math.max(0, y) + up];
  }
}
