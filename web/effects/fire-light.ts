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
  private readonly rounds = new Map<string, { at: Point; far: number; round: Float32Array | undefined }>();
  constructor(readonly blocks?: Blocks) {}
  // How far one sees each way from it, to a part of its light's reach; none where nothing stands so near.
  round(of: Effect): Float32Array | undefined {
    const { rounds } = this, { key, at } = of, far = EffectPlan.reaches(of);
    if (!this.blocks?.all.length || !far) { return undefined; }
    // Of what goes, as a bolt does, only the last place is kept.
    const known = rounds.get(key);
    if (known && known.at[0] === at[0] && known.at[1] === at[1] && known.far === far) { return known.round; }
    // The one that came first is let go, and is worked out again if it is there still.
    if (rounds.size > FireLight.most * 4) { rounds.delete(rounds.keys().next().value!); }
    const round = this.blocks.around(at, FireLight.ways, far), cut = FireLight.parts(round, far) ? round : undefined;
    rounds.set(key, { at, far, round: cut });
    return cut;
  }
  // Each made a part of the whole way, and whether any is less than that.
  private static parts(round: Float32Array, far: number): boolean {
    let cut = false;
    for (let i = 0; i < round.length; i++) { cut ||= round[i]! < far; round[i]! /= far; }
    return cut;
  }
  // Where the middle of a fire's light has leant to, to a part of its reach, as the shader has it.
  static lean([a, b]: Point, up: number): Point {
    return [0.065 * Noise.at(up * 0.5, a), -0.065 * Noise.at(b, up * 0.44)];
  }
  at([x, y]: Point, fires: readonly Effect[], seconds: number): Lit[] {
    const out: Lit[] = [];
    // Asked of every fire in a hall for everybody in view, and nearly all of them are too far.
    for (const of of fires) {
      const { light, grain } = substances[of.substance]!, reach = EffectPlan.reaches(of);
      const dx = (x - of.at[0]) / reach, dy = (y - of.at[1]) / reach, far = Math.hypot(dx, dy);
      if (!light || !reach || far >= 1) { continue; }
      const own = EffectPlan.own(`${of.key}/${of.substance}`), up = EffectPlan.up(seconds, grain.speed);
      const { wavers } = light, [lx, ly] = wavers ? FireLight.lean(own, up) : [0, 0];
      const whole = wavers ? 1 + wavers * 0.45 * Noise.at(up * 0.4, own[0]) : 1;
      const past = this.past(of, [dx - lx * 0.5, dy - ly * 0.5]);
      const strong = (1 - far * far) ** 2 / (1 + 4 * far * far) * whole * past * (of.strong ?? 1);
      if (strong <= 0.02) { continue; }
      out.push({ by: of.key, strong: Math.min(1, strong), far: far * reach, colour: light.colour,
        from: FireLight.one([lx * 0.5 - dx, ly * 0.5 - dy]) });
    }
    return out;
  }
  private static one([x, y]: Point): Point { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }
  // How much of the light goes past whatever stands about, softly at its edges, to a place in parts of its reach.
  private past(of: Effect, [dx, dy]: Point): number {
    const round = this.round(of), far = Math.hypot(dx, dy), { ways } = FireLight;
    if (!round) { return 1; }
    const way = Math.round(Math.atan2(dy, dx) / (2 * Math.PI) * ways);
    let past = 0;
    for (let n = -9; n <= 9; n += 2) { past += round[((way + n) % ways + ways) % ways]! >= far ? 1 : 0; }
    return past / 10;
  }
}
