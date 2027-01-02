import type { GroundHeights } from 'kyr-cartographer';
import type { LitFigure, Shadow, There, Warm } from '../effects/lit-figure';
import { substances } from '../effects/substances';
import { Dapple } from './dapple';
import { SolidDays } from './solid-days';
import { SoftLight } from './soft-light';
import type { Four, SolidPlace, V } from './solid-types';

// Whoever stands among solids, in the light that lies there (SoftLight): dark where the sky is shut out, and warm on
// the side that the lamp is, with their shadow going from it. from: where the place's first square is in the arena.
export class SolidLit implements Pick<LitFigure, 'shadows' | 'lit'> {
  // How high whoever plays stands, by which all are lit.
  up = 0;
  // Or the ground, where it rises and falls, and each is lit where they stand.
  ground?: GroundHeights | undefined;
  private high(at: readonly [number, number]): number { return this.ground ? this.ground.at(at) : this.up; }
  private readonly size: readonly [number, number, number];
  constructor(private readonly place: SolidPlace, private readonly from: readonly [number, number],
    private readonly bytes: Uint8Array) { this.size = SoftLight.size(place); }
  // How open to the sky a place is, and how much of the lamp is seen there, each from 0 to 1.
  private at([x, y, z]: V): { open: number; lamp: number } {
    const { size: [w, h, d], place: { lo }, bytes } = this, each = SoftLight.each(this.place), whole = w * h * d;
    const cell = [x, y, z].map((v, i) => Math.max(0, Math.min(this.size[i]! - 1, Math.floor((v - lo[i]!) / each))));
    const c = cell[0]! + w * (cell[1]! + h * cell[2]!);
    return { open: bytes[c * 4 + 3]! / 255, lamp: bytes[whole * 4 + c * 2 + 1]! / 255 };
  }
  private near({ at: [a, b], tall, seconds }: There): { strong: number; open: number; way: V; far: number } {
    const { from: [x, y], place: { day } } = this, { lamp } = SolidDays.at(this.place, a - x), up = this.high([a, b]),
      here: V = [a - x, b - y, up + tall * 0.6];
    const seen = [0, 0.3, -0.3].map(by => this.at([here[0] + by, here[1], here[2]]));
    const open = seen.reduce((n, s) => n + s.open, 0) / 3, part = seen.filter(s => s.lamp > 0.02).length / 3;
    if (day) {
      // Lit and shaded in turn, as the light that comes through the leaves goes over them.
      const sun = [0.4, 0.9, 1.3].reduce((n, z, i) => n + Dapple.at({ lamp, crown: this.crown([a - x, b - y]) },
        [here[0] + (i - 1) * 0.2, here[1],
        up + z],
        seconds), 0) / 3;
      return { strong: part * sun, open, way: lamp, far: 0 };
    }
    const way: V = [lamp[0] - here[0], lamp[1] - here[1], lamp[2] - here[2]], far = Math.hypot(way[0], way[1], way[2]);
    return { strong: part * Math.min(1, 7 / (1 + far * far)), open, way, far };
  }
  // What is over a place: the one crown of a garden, or the leaves of the wood that it is in.
  private crown([x, y]: readonly [number, number]): Four | undefined {
    const { place, place: { days, crown } } = this;
    return days ? [x, y, 1e4, SolidDays.at(place, x).crown] : crown;
  }
  private static flat([x, y]: V): readonly [number, number] {
    const long = Math.hypot(x, y) || 1;
    return [x / long, y / long];
  }
  private static readonly sun: Warm['colour'] = [255, 206, 140];
  // Whoever is lower than so much, in squares, is of the colour of the earth by day, and is told from it by an edge.
  get edges(): number { return this.place.day ? 0.8 : 0; }
  shadows(there: There): Shadow[] {
    const { strong, open, way } = this.near(there), [x, y] = SolidLit.flat(way), up = this.high(there.at);
    const { lamp } = SolidDays.at(this.place, there.at[0] - this.from[0]);
    const over = this.place.day ? lamp[2] : Math.max(0.5, lamp[2] - up - there.tall), long = Math.hypot(way[0],
      way[1]) * there.tall / over;
    const all: Shadow[] = [{ way: [0, -1], long: there.tall * 0.35, dark: 0.3 * open }];
    if (strong > 0.05) { all.push({ way: [-x, -y], long: Math.min(3.8, long),
      dark: Math.min(this.place.day ? 0.5 : 0.75, strong * 1.6) }); }
    return all;
  }
  lit(there: There): ReturnType<LitFigure['lit']> {
    const { strong, open, way } = this.near(there);
    if (this.place.day) {
      const bright = (0.95 + 0.3 * open + 0.55 * strong) * (there.tall < this.edges ? 1.2 : 1);
      return { dim: 0, bright, warm: strong > 0.03 ? [{ from: SolidLit.flat(way), strong: 0.3 * strong,
        colour: SolidLit.sun }] : [] };
    }
    return { dim: Math.max(0.05, 0.42 - 0.26 * open - 0.4 * strong),
      warm: strong > 0.03 ? [{ from: SolidLit.flat(way), strong: Math.min(0.9, strong * 1.3),
        colour: substances.fire!.light!.colour }] : [] };
  }
}
