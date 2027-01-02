import type { Blocks } from './blocks';
import { EffectPlan } from './effect-plan';
import type { Effect, Point, Rgb } from './effect-types';
import { Noise } from './noise';
import { substances } from './substances';

// The light of one fire where somebody stands: how strongly, from 0 to 1; which way it comes from, as the flame leans
// at the moment; and how far off it is, in squares.
export interface Lit { by: string; strong: number; from: Point; far: number; colour: Rgb }

// What is so of a fire at a moment wherever it is asked of, once anybody is so near: how far the middle of its light
// has leant; how strong it is; and how far it goes each way.
interface Burns { of: Effect; now?: Near }
interface Near { lean: Point; strong: number; colour: Rgb; round: Float32Array | undefined }

// The light of the fires of a place, and what stands in it: how far each fire's goes every way about it, worked out
// once for as long as it stands there; and what of it reaches a point at a time.
export class FireLight {
  // How many ways round it is known, and how many fires there may be that are cut.
  static readonly ways = 512;
  static readonly most = 64;
  private static readonly kept = 1000;
  private readonly rounds = new Map<string, { at: Point; far: number; round: Float32Array | undefined }>();
  constructor(readonly blocks?: Blocks) {}
  // How far one sees each way from it, to a part of its light's reach; none where nothing stands so near.
  round(of: Effect): Float32Array | undefined {
    const { rounds } = this, { key, at } = of, far = EffectPlan.reaches(of);
    if (!this.blocks?.all.length || !far) { return undefined; }
    // Of what goes, as a bolt does, only the last place is kept.
    const known = rounds.get(key);
    if (known && known.at[0] === at[0] && known.at[1] === at[1] && known.far === far) {
      // Asked for of late, it is the last to be let go: a hall has more lights that lie still, as gold, than are kept.
      rounds.delete(key);
      rounds.set(key, known);
      return known.round;
    }
    if (rounds.size > FireLight.kept) { rounds.delete(rounds.keys().next().value!); }
    const round = this.blocks.around(at, FireLight.ways, far), cut = FireLight.parts(round, far) ? round : undefined;
    rounds.delete(key);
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
    const out: Lit[] = [], all = this.burning(fires, seconds), { places } = this;
    // Asked of every fire in a hall for everybody in view, and nearly all of them are too far: so where they are is in
    // one row of numbers.
    for (let i = 0, n = 0; i < all.length; i++, n += 3) {
      const reach = places[n + 2]!, dx = (x - places[n]!) / reach, dy = (y - places[n + 1]!) / reach;
      const far2 = dx * dx + dy * dy;
      if (far2 >= 1) { continue; }
      const one = all[i]!, { strong: whole, colour, round, lean: [lx, ly] } = one.now ??= this.burns(one.of, seconds);
      const fall = (1 - far2) ** 2 / (1 + 4 * far2) * whole;
      const strong = fall <= 0.02 ? 0 : fall * FireLight.past(round, dx - lx * 0.5, dy - ly * 0.5);
      if (strong <= 0.02) { continue; }
      out.push({ by: one.of.key, strong: Math.min(1, strong), far: Math.sqrt(far2) * reach, colour,
        from: FireLight.one([lx * 0.5 - dx, ly * 0.5 - dy]) });
    }
    return out;
  }
  // Worked out once in a frame, and not again for each of a hundred who stand there.
  private burning(fires: readonly Effect[], seconds: number): readonly Burns[] {
    const { now } = this;
    if (now?.fires === fires && now.seconds === seconds) { return now.all; }
    const all: Burns[] = [];
    if (this.places.length < fires.length * 3) { this.places = new Float64Array(fires.length * 6); }
    for (const of of fires) {
      const { at } = of, reach = of.floor || !substances[of.substance]!.light ? 0 : EffectPlan.reaches(of);
      // One told to reach nobody lights nobody: a distance divided by nothing had turned whoever stood there black.
      if (reach <= 0) { continue; }
      const { places } = this, n = all.push({ of }) * 3;
      places[n - 3] = at[0]; places[n - 2] = at[1]; places[n - 1] = reach;
    }
    this.now = { fires, seconds, all };
    return all;
  }
  // Where each of those is, and how far its light goes: three numbers to each.
  private places = new Float64Array(192);
  // Of most of them nobody asks, for nobody is near.
  private burns(of: Effect, seconds: number): Near {
    const { substance, key, strong = 1 } = of, { light, grain } = substances[substance]!, { wavers, colour } = light!;
    const own = EffectPlan.own(`${key}/${substance}`), up = EffectPlan.up(seconds, grain.speed);
    const whole = wavers ? 1 + wavers * (0.45 * Noise.at(up * 0.4, own[0]) + 0.1 * Noise.at(up * 2.6, own[1])) : 1;
    return { lean: wavers ? FireLight.lean(own, up) : [0, 0], strong: whole * strong, colour, round: this.round(of) };
  }
  private now?: { fires: readonly Effect[]; seconds: number; all: readonly Burns[] };
  private static one([x, y]: Point): Point { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }
  // How much of the light goes past whatever stands about, softly at its edges, to a place in parts of its reach.
  private static past(round: Float32Array | undefined, dx: number, dy: number): number {
    const far = Math.hypot(dx, dy), { ways } = FireLight;
    if (!round) { return 1; }
    const way = Math.round(Math.atan2(dy, dx) / (2 * Math.PI) * ways);
    let past = 0;
    for (let n = -9; n <= 9; n += 2) { past += round[((way + n) % ways + ways) % ways]! >= far ? 1 : 0; }
    return past / 10;
  }
}
