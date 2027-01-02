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
  static readonly ways = 2 ** 9;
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
    const out: Lit[] = [], all = this.burning(fires, seconds), { places } = this, near = this.about(x, y);
    // Asked of every fire in a hall for everybody in view, and nearly all of them are too far: so where they are is in
    // one row of numbers.
    for (const i of near) {
      const n = i * 4, reach = places[n + 2]!, dx = (x - places[n]!) / reach, dy = (y - places[n + 1]!) / reach;
      const far2 = dx * dx + dy * dy;
      if (far2 >= 1) { continue; }
      const one = all[i]!, { strong: whole, colour, round, lean: [lx, ly] } = one.now ??= this.burns(one.of, seconds);
      const fall = (1 - far2) ** 2 / (1 + 4 * far2) * whole;
      const strong = fall <= FireLight.least ? 0 : fall * FireLight.past(round, dx - lx * 0.5, dy - ly * 0.5);
      if (strong <= FireLight.least) { continue; }
      out.push({ by: one.of.key, strong: Math.min(1, strong), far: Math.sqrt(far2) * reach, colour,
        from: FireLight.one(lx * 0.5 - dx, ly * 0.5 - dy) });
    }
    return out;
  }
  // Which of them may reach a place, in the order that they were told in: by the square of the floor that it is in, as
  // a hundred who stand in a crowd are in a few of those, and there may be hundreds of lights. Small ones are put in
  // their squares as they are told, and the great are asked where they go as anybody stands there.
  private static readonly square = 4;
  private static readonly small = 4;
  private readonly squares = new Map<number, number[]>();
  private readonly near = new Map<number, readonly number[]>();
  private great: number[] = [];
  private static key(across: number, down: number): number { return across * 65536 + down; }
  private put(n: number, [x, y]: Point, far: number): void {
    if (far > FireLight.small) { this.great.push(n); return; }
    const { squares } = this, { square } = FireLight, { floor } = Math;
    const right = floor((x + far) / square), under = floor((y + far) / square);
    for (let i = floor((x - far) / square); i <= right; i++) {
      for (let j = floor((y - far) / square); j <= under; j++) {
        const key = FireLight.key(i, j), had = squares.get(key);
        if (had) { had.push(n); } else { squares.set(key, [n]); }
      }
    }
  }
  private about(x: number, y: number): readonly number[] {
    const { near, places } = this, { square } = FireLight;
    const across = Math.floor(x / square), down = Math.floor(y / square);
    const key = FireLight.key(across, down), known = near.get(key);
    if (known) { return known; }
    const out = [...this.squares.get(key) ?? []], l = across * square, t = down * square;
    for (const i of this.great) {
      const a = places[i * 4]!, b = places[i * 4 + 1]!, reach = places[i * 4 + 3]!;
      const dx = Math.max(l - a, 0, a - l - square), dy = Math.max(t - b, 0, b - t - square);
      if (dx * dx + dy * dy <= reach * reach) { out.push(i); }
    }
    out.sort(FireLight.rising);
    near.set(key, out);
    return out;
  }
  private static rising(this: void, a: number, b: number): number { return a - b; }
  // Worked out once in a frame, and not again for each of a hundred who stand there.
  private burning(fires: readonly Effect[], seconds: number): readonly Burns[] {
    const { now } = this;
    if (now?.fires === fires && now.seconds === seconds) { return now.all; }
    const all: Burns[] = [];
    this.squares.clear(); this.near.clear();
    this.great = [];
    if (this.places.length < fires.length * 4) { this.places = new Float64Array(fires.length * 8); }
    for (const of of fires) {
      const { at } = of, reach = of.floor || !substances[of.substance]!.light ? 0 : EffectPlan.reaches(of);
      // One told to reach nobody lights nobody: a distance divided by nothing had turned whoever stood there black.
      const counts = reach > 0 ? FireLight.counts(of) : 0;
      if (counts <= 0) { continue; }
      const { places } = this, n = all.push({ of }) * 4;
      places[n - 4] = at[0]; places[n - 3] = at[1]; places[n - 2] = reach; places[n - 1] = reach * counts;
      this.put(all.length - 1, at, reach * counts);
    }
    this.now = { fires, seconds, all };
    return all;
  }
  // How little of a light is none.
  private static readonly least = 0.02;
  // No further than this part of its reach is there as much of a steady light as that (at): one that is going out, as
  // most of those of blows are, lights hardly anybody.
  private static counts({ substance, strong = 1 }: Effect): number {
    const times = strong / FireLight.least;
    if (substances[substance]!.light!.wavers) { return 1; }
    return times <= 1 ? 0 : Math.min(1, Math.sqrt(Math.min((times - 1) / 4, 1 - Math.sqrt(1 / times))) + 1e-6);
  }
  // Where each of those is, how far its light goes, and how far there is enough of it: four numbers to each.
  private places = new Float64Array(192);
  // Of most of them nobody asks, for nobody is near.
  private burns(of: Effect, seconds: number): Near {
    const { substance, key, strong = 1 } = of, { light, grain } = substances[substance]!, { wavers, colour } = light!;
    // That of a blow is steady, and there may be eight hundred of them.
    if (!wavers) { return { lean: FireLight.upright, strong, colour, round: this.round(of) }; }
    const own = EffectPlan.own(`${key}/${substance}`), up = EffectPlan.up(seconds, grain.speed);
    const whole = 1 + wavers * (0.45 * Noise.at(up * 0.4, own[0]) + 0.1 * Noise.at(up * 2.6, own[1]));
    return { lean: FireLight.lean(own, up), strong: whole * strong, colour, round: this.round(of) };
  }
  private static readonly upright: Point = [0, 0];
  private now?: { fires: readonly Effect[]; seconds: number; all: readonly Burns[] };
  private static one(x: number, y: number): Point { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }
  // How much of the light goes past whatever stands about, softly at its edges, to a place in parts of its reach.
  private static past(round: Float32Array | undefined, dx: number, dy: number): number {
    if (!round) { return 1; }
    // Asked some thousands of times in a frame: a way round past the last is the first again, by its lowest bits.
    const far = Math.sqrt(dx * dx + dy * dy), { ways } = FireLight, last = ways - 1;
    const way = Math.round(Math.atan2(dy, dx) / (2 * Math.PI) * ways);
    let past = 0;
    for (let n = -9; n <= 9; n += 2) { if (round[way + n & last]! >= far) { past++; } }
    return past / 10;
  }
}
