import { EffectPlan } from '../effect-plan';
import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held } from './fire-parts';
import type { Four, Piece } from './piece';

// A blow as its force is seen: a name for it; where on whoever it met it landed, and how high; which way it went along
// the floor, a length of one; with what; how hard it was, of what they had left and of all that they can have; whether
// they fell by it; whether it was the last of those loosed together; how large they are, one being a man; and how many
// seconds since.
export interface Struck { key: string; at: Point; up: number; way: Point; with: string; hard: number; share: number;
  kills: boolean; last: boolean; large: number; since: number }
type Rgb = readonly [number, number, number];
interface Tint { hue: Rgb; heart: Rgb; shines: number; light?: string }
interface Small { wide: number; shines: number; turned: Four; self: Four }
// One thing that flies off: how fast, and which way along the floor; how fast up, and from how high; when it first
// comes down; and for how long it is seen.
interface Flung { go: Point; rise: number; up: number; first: number; life: number; tint: Small }
// How strong a blow is, all that it throws off, and the name and the place of its light.
interface Thrown { strong: number; all: readonly Flung[]; light: Pick<Effect, 'key' | 'at'> }

// What every blow has, whatever it was struck with (DR-717): how far it throws whoever took it, and for how long it
// holds them first; what it flings off them; and the light that leaps out of it and is slow to go. Each goes by how
// much was done: a graze is small, and a kill is large. All are functions of the blow and of the time since alone.
export class Force {
  // What flies off somebody by what they were struck with: its colour, and that of its heart; whether it shines; and
  // the name of its light, where it gives any.
  private static readonly tints: Readonly<Record<'magic' | 'fire' | 'cold' | 'acid' | 'dust', Tint>> = {
    magic: { hue: [0.5, 0.24, 1], heart: [1, 0.93, 0.86], shines: 1, light: 'light of magic' },
    fire: { hue: [1, 0.36, 0.06], heart: [1, 0.86, 0.5], shines: 1, light: 'light of fire' },
    cold: { hue: [0.5, 0.68, 0.9], heart: [0.97, 1, 1.05], shines: 0 },
    acid: { hue: [0.24, 0.48, 0.05], heart: [0.8, 1, 0.35], shines: 0 },
    dust: { hue: [0.3, 0.27, 0.25], heart: [0.46, 0.43, 0.4], shines: 0 } };
  private static readonly of: Readonly<Record<string, keyof typeof Force.tints>> = { magic_missile: 'magic',
    burning_hands: 'fire', flaming_sphere: 'fire', fireball: 'fire', burning: 'fire',
    scorching_ray: 'fire', ray_of_frost: 'cold', cone_of_cold: 'cold', ice_storm: 'cold', shatter: 'cold',
    oil_flask: 'fire', acid_arrow: 'acid', acid_clinging: 'acid' };
  static tint(what: string): Tint { return this.tints[this.of[what] ?? 'dust']; }
  // How strong it is, from 0.15 to 1.
  static strong({ hard, share, kills, last, large }: Pick<Struck, 'hard' | 'share' | 'kills' | 'last' | 'large'>):
  number {
    const did = 0.16 + 0.24 * Math.min(1, hard) + 0.2 * share + (kills ? 0.2 : 0) + (last ? 0.1 : 0);
    return Math.max(0.15, Math.min(1, did * (0.55 + 0.6 * Math.min(1.6, large))));
  }
  // For how long whoever took it is held where they are, in seconds: a frame or two, and three for a great one.
  static holds(strong: number): number { return 0.02 + 0.035 * strong; }
  // How far along its way they have been thrown, in parts of how far they will be: nothing while they are held; out at
  // once; and, where they live, back again more slowly.
  static push(since: number, strong: number, lives: boolean): number {
    const t = since - this.holds(strong);
    if (t <= 0) { return 0.1 * Math.min(1, since * 60); }
    return lives ? Math.min(1, 0.1 + t / 0.05) * (1 - F.soft((t - 0.05) / 0.3)) : 0.1 + 0.9 * F.nears(t, 7.5);
  }
  // How far through being hurt somebody is, who is as bent by it as they will be at a part of that (at): there at once,
  // held, and then slowly back.
  static bends(since: number, strong: number, at: number): number {
    const held = 0.016 + this.holds(strong), lasts = 0.26 + 0.2 * strong;
    return since < held ? at * Math.min(1, (since + 0.016) / 0.032)
      : Math.min(1, at + (1 - at) * (since - held) / lasts);
  }
  // What it throws off them, on the side that it came from; and past them too, where it killed them. It falls, leaps
  // once, and lies there as it pales.
  // What shines is drawn out behind itself; a chip of plain matter hardly is, or it would be as long as a dagger.
  static bits(one: Struck): Piece[] {
    const out: Piece[] = [], { at, since } = one, { strong, all } = this.thrown(one);
    const t = since - this.holds(strong) * 0.5;
    if (t < 0) { return out; }
    for (const bit of all) {
      const { life, go: [x, y], tint } = bit;
      if (t >= life) { continue; }
      const was = Math.max(0, t - (tint.shines ? 0.035 : 0.009)), on = this.along(bit, t), up = this.high(bit, t);
      const ago = this.along(bit, was) - on;
      out.push(this.bit({ at: [at[0] + x * on, at[1] + y * on], up },
        [x * ago, this.high(bit, was) - up - y * ago], tint, Math.min(1, (life - t) / (life * 0.6))));
    }
    return out;
  }
  // All that a blow throws off, and its light but for how bright that is: worked out as it is first seen, and not in
  // every frame, since each has a dozen bits and a late fight has eight hundred blows at once (OR-14393). Whoever asks
  // again of a blow asks with the same record of it, in which its age alone is another.
  private static readonly all = new WeakMap<Struck, Thrown>();
  private static thrown(one: Struck): Thrown {
    const had = this.all.get(one);
    if (had) { return had; }
    const { key, at: [a, b], way: [x, y] } = one, strong = this.strong(one), many = Math.round(2 + 11 * strong ** 1.3);
    const made: Thrown = { strong, all: Array.from({ length: many }, (_, i) => this.flung(one, strong, i)),
      light: { key: `${key}/light`, at: [a - x * 0.3, b - y * 0.3] } };
    this.all.set(one, made);
    return made;
  }
  private static readonly weight = 13;
  // One of them. on: it goes past them; dull: it is their own dust, which does not shine.
  private static flung({ key, kills, up, way: [x, y], with: what }: Struck, strong: number, i: number): Flung {
    const own = `${key}/bit/${i}`, [a, b] = EffectPlan.drawn(own), on = kills && i % 5 > 2, dull = i % 4 === 3, { weight } = this;
    const turn = Math.atan2(-y, -x) + (on ? Math.PI : 0) + (a / 32 - 1) * (on ? 0.5 : 1.05);
    const fast = (1.6 + 3.4 * EffectPlan.drawn(`${own}/fast`)[0] / 64) * (0.7 + 0.8 * strong) * (on ? 1.3 : 1);
    const rise = (1 + 2.6 * EffectPlan.drawn(`${own}/up`)[0] / 64) * (0.7 + 0.6 * strong), tint = this.tint(dull ? '' : what);
    return { go: [Math.cos(turn) * fast, Math.sin(turn) * fast], rise, up,
      life: 0.3 + 0.8 * (b / 64) ** 2 + 0.3 * strong,
      first: (rise + Math.sqrt(rise * rise + 2 * weight * up)) / weight,
      tint: this.small(tint, (tint.shines ? 0.034 : 0.019) * (0.75 + 0.5 * strong)) };
  }
  // For how many seconds of its first pace it has gone along the floor, and how high it is.
  private static along({ first }: Flung, t: number): number {
    return t < first ? t : first + F.nears(t - first, 5) * 0.12;
  }
  private static high({ first, rise, up }: Flung, t: number): number {
    const { weight } = this, next = t - first;
    return next < 0 ? up + rise * t - weight * t * t / 2
      : Math.max(0.01, rise * 0.28 * next - weight * next * next / 2);
  }
  // What is the same of many small things: how wide each is, and its colours as the card has them.
  static small({ hue, heart, shines }: Pick<Tint, 'hue' | 'heart' | 'shines'>, wide: number): Small {
    return { wide, shines, turned: [...hue, 0], self: [...heart, 0] };
  }
  // Something small that flies, from a place on the screen to where it is, or as it lies.
  static bit({ at, up }: Held, [x, y]: Point, { wide, shines, turned, self }: Small, much: number): Piece {
    const far = Math.sqrt(x * x + y * y), long = Math.max(far, wide * 1.6);
    const way: Point = far > 0.01 ? [-x / far, -y / far] : [1, 0];
    return { of: 'bit', at, up, row: at[1] + 0.04, box: [-long / 2 - wide, -wide, long / 2 + wide, wide], way,
      form: [much, shines, (long / 2 + wide) / wide, 0], turned, self };
  }
  // The light that leaps out of it, on the side that it came from: up in two frames, and a good while in going.
  static light(one: Struck): Effect | undefined {
    const { light } = this.tint(one.with), { since } = one, { strong, light: { key, at } } = this.thrown(one);
    const now = Math.min(1, 0.3 + since * 24) * Math.exp(-Math.max(0, since - 0.05) * 5.5);
    if (!light || now < 0.02) { return undefined; }
    return { key, at, substance: light, shape: 'none', size: 1,
      reach: 1.3 + 2 * strong, bright: (0.5 + 1.1 * strong) * now, strong: Math.min(1, 1.4 * strong) * now };
  }
  // Small lights that are many at once share so much between them, so that the floor is not flooded: each keeps its
  // part of what there would be, and so none leaps as another comes.
  static shared(lights: readonly Effect[], most = 4): Effect[] {
    const whole = lights.reduce((n, l) => n + (l.bright ?? 1), 0), part = Math.min(1, most / (whole || 1));
    return lights.map(l => ({ ...l, bright: (l.bright ?? 1) * part }));
  }
}
