import type { Box, Effect, Point, Shape, Substance, View } from './effect-types';
import { shapes } from './shapes';
import { substances } from './substances';

// One picture to be made: what of, where on the canvas it goes, and how many points it is made at, each way.
export interface Cell {
  of: Effect; what: Substance; shape: Shape; lights: boolean; own: Point; up: number;
  // In sizes about its middle, up being more; and in the canvas's points.
  within: Box; on: Box; made: Point;
}

interface Asked { name: string; seconds: number; lights: boolean; view: View }

// What is to be drawn of so many effects in a view at a time: a function of these alone, with nothing kept between.
export class EffectPlan {
  // A grain's whole way round (the shader's grid of 64, times the hundred that its smallest steps are counted in).
  private static readonly round = 6400;
  // A picture is made at no more points than this, each way, and at more than the canvas has where it is very small.
  private static readonly most = 512;
  private static readonly small = 40;
  static cells(effects: readonly Effect[], view: View, seconds: number, lights = false): Cell[] {
    return effects.flatMap(of => EffectPlan.made(of).filter(s => !lights || substances[s]!.light)
      .map(name => EffectPlan.cell(of, { name, seconds, lights, view })).filter(c => EffectPlan.seen(c.on, view)));
  }
  static made({ substance }: Effect): string[] {
    const { behind = [], before = [] } = substances[substance]!;
    return [...behind, substance, ...before];
  }
  // How far an effect reaches, in squares of the floor, all that is seen with it.
  static reach({ at: [x, y], size, shape, toward = 0, ...of }: Effect): Box {
    const all = EffectPlan.made({ at: [x, y], size, shape, ...of })
      .map(name => EffectPlan.within(substances[name]!, shapes[shape]!, toward));
    return [x + size * Math.min(...all.map(b => b[0])), y - size * Math.max(...all.map(b => b[3])),
      x + size * Math.max(...all.map(b => b[2])), y - size * Math.min(...all.map(b => b[1]))];
  }
  // Two numbers of a key's own, from 0 to 64.
  static own(key: string): Point {
    let n = 2166136261;
    for (const c of key) { n = Math.imul(n ^ c.codePointAt(0)!, 16777619); }
    n = Math.imul(n ^ n >>> 15, 2246822507) >>> 0;
    return [n % 6400 / 100, Math.floor(n / 6400) % 6400 / 100];
  }
  private static cell(of: Effect, { name, seconds, lights, view }: Asked): Cell {
    const what = substances[name]!, shape = shapes[of.shape]!, points = of.size * view.scale;
    const reach = (what.light?.reach ?? 1) / Math.sqrt(of.size);
    const within: Box = lights ? [-reach, -reach, reach, reach] : EffectPlan.within(what, shape, of.toward ?? 0);
    const [x, y] = [view.x + of.at[0] * view.scale, view.y + of.at[1] * view.scale];
    const on: Box = [x + within[0] * points, y - within[3] * points, x + within[2] * points, y - within[1] * points];
    return { of, what, shape, lights, own: EffectPlan.own(`${of.key}/${name}`), within, on,
      up: seconds * what.grain.speed % EffectPlan.round, made: EffectPlan.points(on, lights, what) };
  }
  private static points(on: Box, lights: boolean, { hides, grain }: Substance): Point {
    if (lights) { return [48, 48]; }
    const [wide, tall] = [on[2] - on[0], on[3] - on[1]], long = Math.max(wide, tall);
    // What has no edge to lose is made at half.
    const fine = (long < EffectPlan.small * 2 ? 2 : 1) * (hides === 1 && !grain.sharp ? 0.5 : 1);
    const by = Math.min(fine, EffectPlan.most / long);
    return [Math.max(2, Math.ceil(wide * by)), Math.max(2, Math.ceil(tall * by))];
  }
  private static within({ rises, widens, sways, grain: { ragged } }: Substance, shape: Shape, toward: number): Box {
    const { long, from, to, flat, hollow = 0 } = shape, wide = hollow + Math.max(from, to);
    const [x, y] = [Math.cos(toward) * long, Math.sin(toward) * long];
    const more = (1 + 0.6 * ragged) * Math.max(1, widens) * wide + sways, down = wide * flat * (1 + 0.5 * ragged);
    const up = rises * 1.25 + (1 + 0.4 * ragged) * wide * flat;
    return [Math.min(0, x) - more, Math.min(0, y) - down, Math.max(0, x) + more, Math.max(0, y) + up];
  }
  private static seen([l, t, r, b]: Box, { wide, tall }: View): boolean {
    return r > 0 && b > 0 && l < wide && t < tall;
  }
}
