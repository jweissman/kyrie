import type { Blocks } from './blocks';
import { EffectPlan } from './effect-plan';
import type { Effect, Point, Rgb } from './effect-types';
import { Noise } from './noise';
import { substances } from './substances';

// The light of one fire where somebody stands: how strongly, from 0 to 1; which way it comes from, as the flame leans
// at the moment; and how far off it is, in squares.
export interface Lit { by: string; strong: number; from: Point; far: number; colour: Rgb }

// The light of the fires of a place, and what stands in it: how far each fire's goes every way about it, worked out
// once for as long as it stands there; and what of it reaches a point at a time.
export class FireLight {
  // How many ways round it is known, and how many fires there may be that are cut.
  static readonly ways = 512;
  static readonly most = 64;
  private readonly rounds = new Map<string, Float32Array>();
  constructor(readonly blocks?: Blocks) {}
  // How far the light of an effect goes, in squares.
  static reach({ substance, size }: Effect): number {
    return (substances[substance]!.light?.reach ?? 0) * Math.sqrt(size);
  }
  // How far one sees each way from it, to a part of its light's reach.
  round(of: Effect): Float32Array | undefined {
    const at = `${of.key}@${of.at.join()}`, far = FireLight.reach(of);
    if (!this.blocks?.all.length || !far) { return undefined; }
    if (!this.rounds.has(at)) {
      if (this.rounds.size > FireLight.most * 4) { this.rounds.clear(); }
      this.rounds.set(at, this.blocks.around(of.at, FireLight.ways, far).map(n => n / far));
    }
    return this.rounds.get(at);
  }
  // Where the middle of a fire's light has leant to, to a part of its reach, as the shader has it.
  static lean([a, b]: Point, up: number): Point {
    return [0.13 * Noise.at(up * 0.5, a), -0.13 * Noise.at(b, up * 0.44)];
  }
  at([x, y]: Point, fires: readonly Effect[], seconds: number): Lit[] {
    return fires.flatMap(of => {
      const { light, grain } = substances[of.substance]!, reach = FireLight.reach(of);
      const [dx, dy] = [(x - of.at[0]) / reach, (y - of.at[1]) / reach], far = Math.hypot(dx, dy);
      if (!light || far >= 1) { return []; }
      const own = EffectPlan.own(`${of.key}/${of.substance}`), up = EffectPlan.up(seconds, grain.speed);
      const [lx, ly] = FireLight.lean(own, up), whole = 1 + light.wavers * 0.5 * Noise.at(up * 0.4, own[0]);
      const past = this.past(of, [dx - lx * 0.5, dy - ly * 0.5]);
      const strong = (1 - far) ** 1.4 * whole * past * (of.strong ?? 1);
      return strong > 0.02 ? [{ by: of.key, strong: Math.min(1, strong), far: far * reach, colour: light.colour,
        from: FireLight.one([lx * 0.5 - dx, ly * 0.5 - dy]) }] : [];
    });
  }
  private static one([x, y]: Point): Point { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }
  // How much of the light goes past whatever stands about, softly at its edges, to a place in parts of its reach.
  private past(of: Effect, [dx, dy]: Point): number {
    const round = this.round(of), far = Math.hypot(dx, dy), { ways } = FireLight;
    if (!round) { return 1; }
    const way = Math.round(Math.atan2(dy, dx) / (2 * Math.PI) * ways), taps = [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9];
    return taps.filter(n => round[((way + n) % ways + ways) % ways]! >= far).length / taps.length;
  }
}
