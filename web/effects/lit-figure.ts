import type { Blocks } from './blocks';
import type { Effect, Point, Rgb } from './effect-types';
import { FireLight, type Lit } from './fire-light';

// Somebody in a place: where, in squares of the floor; when; and how tall they are.
export interface There { at: Point; seconds: number; tall: number }
// A shadow along the floor: which way; how long, in squares; and how dark, from 0 to 1.
export interface Shadow { way: Point; long: number; dark: number }
// The fires nearest them, each by where it is from them and how strongly it lights them.
export interface Warm { from: Point; strong: number; colour: Rgb }

// Somebody in the light of the place where they stand (DR-690): darker where the floor is in shade, warm on the side
// that a fire is; with the sun's shadow falling as the painted ones do, and one away from each near fire, wavering as
// it does.
export class LitFigure {
  // How the sun's shadows go, for each square that a thing is high, and how dark they are, as the floors are painted
  // (kyr-cartographer's relief, shade.ts).
  static readonly sun: Point = [0.62, 1];
  private static readonly dark = 0.42;
  // How far a fire's shadow goes from somebody as tall as a man, by how far the fire is, in squares.
  private static readonly fall = { least: 1.3, each: 0.42, most: 3.8, tall: 1.42 } as const;
  // light: the same that the floor is lit by, so that what stands about a fire is looked for once.
  constructor(private readonly blocks: Blocks, private readonly light = new FireLight(blocks)) {}
  // How far they are in the shade of something between them and the sun, from 0 to 1, by a few points about their feet.
  // Asked for their shadow and again for themselves, of the same place.
  shaded(at: Point): number {
    const known = this.shades.get(at);
    if (known !== undefined) { return known; }
    const { sun: [sx, sy], spots } = LitFigure, [x, y] = at;
    const dark = spots.filter(([a, b]) => !this.blocks.clear([x + a, y + b], [x + a - sx * 1.6, y + b - sy * 1.6]));
    this.shades.set(at, dark.length / spots.length);
    return dark.length / spots.length;
  }
  private readonly shades = new WeakMap<Point, number>();
  private static readonly spots: readonly Point[] = [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.18], [0, -0.18]];
  // The sun's, and those of the nearest three fires: more than that are none.
  shadows(there: There, fires: readonly Effect[]): Shadow[] {
    return LitFigure.shadows(there, this.shaded(there.at), this.near(there, fires));
  }
  static shadows(there: There, shaded: number, near: readonly Lit[]): Shadow[] {
    const { sun: [sx, sy], dark, fall } = LitFigure, long = Math.hypot(sx, sy), light = 1 - shaded;
    const by = there.tall / fall.tall;
    return [{ way: [sx / long, sy / long], long: there.tall * long, dark: dark * (0.15 + 0.85 * light) },
      ...near.slice(0, 3).map(({ from: [x, y], far, strong }): Shadow => ({ way: [-x, -y],
        long: Math.min(fall.most, fall.least + fall.each * far) * by, dark: 0.55 * Math.min(1, 1.4 * strong) }))];
  }
  // How much darker they are than they are drawn, and the two fires that light them most.
  // bright: how many times as bright they are as they are drawn, in the open by day, in place of how dim.
  lit(there: There, fires: readonly Effect[]): { dim: number; warm: readonly Warm[]; bright?: number } {
    return LitFigure.lit(this.shaded(there.at), this.near(there, fires));
  }
  static lit(shaded: number, near: readonly Lit[]): { dim: number; warm: readonly Warm[] } {
    const whole = Math.min(1, near.reduce((n, l) => n + l.strong, 0));
    return { dim: Math.max(0, 0.2 + 0.24 * shaded - 0.34 * whole), warm: near.slice(0, 2) };
  }
  // The fires at a place, the strongest first: asked twice in a frame as the shade is, and kept for that frame.
  near({ at, seconds }: There, fires: readonly Effect[]): readonly Lit[] {
    const known = this.lights.get(at);
    if (known?.seconds === seconds && known.fires === fires) { return known.all; }
    const all = this.light.at(at, fires, seconds).sort((a, b) => b.strong - a.strong);
    this.lights.set(at, { seconds, fires, all });
    return all;
  }
  private readonly lights = new WeakMap<Point, { seconds: number; fires: readonly Effect[]; all: readonly Lit[] }>();
}
