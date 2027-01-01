import type { Effect, Point } from '../effect-types';
import { bodies, slabs } from './fire-body';
import { FireLeft } from './fire-left';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import type { Piece } from './piece';

// Where a fire bursts, and how far it reaches.
export interface Burst { key: string; to: Point; far: number }

// A burst of fire, by how long since it was, in seconds (DR-717): the fire, which spreads along the floor, lifts and
// goes off as smoke; what it flings; the air that it drives out; its light; and what it leaves.
export class FireBurst {
  // How long its fire and its smoke, its embers and its scorch are seen.
  static readonly times = { burns: 4.4, embers: 4.2, scorch: 7 } as const;
  private static readonly weight = 11;
  static at(one: Burst, t: number): Shown {
    if (t >= this.times.scorch) { return F.nothing; }
    const { key, to, far } = one, among = t < this.times.burns ? this.fire(one, t) : [];
    for (let i = 0; i < 6; i++) {
      for (const p of FireLeft.hearth(`${key}/burns/${i}`, i, { to, far, t })) { among.push(p); }
    }
    for (let i = 0; i < 4; i++) {
      const own = `${key}/smokes/${i}`, turn = i * 1.9 + F.part(own) * 2, off = far * 0.5 * (i ? 1 : 0);
      const from: Point = [to[0] + Math.cos(turn) * off, to[1] + Math.sin(turn) * off];
      for (const p of FireLeft.smokes(own, from, t - 1.3 - i * 0.2, 0.3)) { among.push(p); }
    }
    among.sort(F.rows);
    return { under: this.floor(one, t), among, over: this.flung(one, t), lights: this.lights(one, t) };
  }
  // The fire itself, in slabs from the furthest to the nearest. Its light goes first; then it lifts, narrows, drifts
  // and thins, and is out of the picture before it is gone.
  private static fire({ key, to, far }: Burst, t: number): Piece[] {
    const { soft, nears } = F, [a, b] = F.own(key), u = t / this.times.burns;
    const R = far * (0.14 + 0.56 * nears(t, 12) + 0.05 * Math.min(1, t))
      * (1 - 0.16 * soft((t - 0.55) / 1.9) + 0.34 * soft((t - 1.8) / 2.4));
    const heat = Math.min(1, 0.9 + t * 2) * 1.38 * Math.exp(-Math.max(0, t - 0.12) * 1.75);
    const lift = far * (0.04 + 0.16 * nears(t, 2)) + 1.9 * Math.max(0, t - 0.4) ** 1.5;
    const tall = 0.72 + 0.34 * soft(t / 1.1), drift = 1.1 * soft((t - 0.5) / 2.5);
    const skirt = 0.44 * (1 - soft((t - 0.1) / 1.25)) - 0.06, { of, deep } = slabs, wide = R * deep * 2 / of;
    const top = lift + R * tall * 1.75, foot = skirt > 0 ? 0 : Math.max(0, lift - R * tall * 1.5);
    const turned = [0.5 + 0.82 * nears(t, 7), skirt, Math.max(0, u - 0.1) * 0.5, 1.25 * (1 - soft((u - 0.2) / 0.8))];
    return Array.from({ length: of }, (_, i): Piece => {
      const y = -R * deep + i * wide;
      // The nearer a slab, the further down the screen it begins.
      return { of: 'fireBody', at: to, row: to[1] + y + wide / 2,
        box: [-R * 1.9, foot - (y + wide), R * 1.9 + drift * top * top * 0.045, top - y],
        form: [bodies.blast, R, drift, heat], turned: turned as unknown as Piece['form'],
        self: [a, b, 0.5 * nears(t, 7) + t * 0.42, 1], stood: [lift, tall, i] };
    });
  }
  // Soot, which is there as soon as the fire is over it, with the embers in it; and the air driven out along the floor
  // ahead of the fire, thinner the further.
  private static floor({ key, to, far }: Burst, t: number): Piece[] {
    const { embers, scorch } = this.times, [a, b] = F.own(key), wide = far * 1.25;
    const seen = F.soft(t / 0.16) * (1 - F.soft((t - scorch + 2) / 2)), live = Math.max(0, 1 - t / embers);
    const soot: Piece = { of: 'fireFloor', at: to, box: [-wide, -wide, wide, wide],
      form: [0, far * 1.05, Math.min(1, 1.5 * live), 1.05], self: [a, b, t, seen] };
    if (t >= 0.5) { return [soot]; }
    const u = t / 0.5, off = far * (0.3 + 1.35 * (1 - (1 - u) ** 2.4)), m = off * 1.4;
    return [soot, { of: 'fireFloor', at: to, box: [-m, -m, m, m], form: [1, off, u, 1.25 * (1 - u) ** 1.3],
      turned: [0.9 * (1 - u) ** 2, 0, 0, 0], self: [b, a, t, Math.min(1, t / 0.05)] }];
  }
  // Its light goes up with it, and is red before it is gone; then what there is of the small flames', and the embers'.
  private static lights({ key, to, far }: Burst, t: number): Effect[] {
    const [a, b] = F.own(key), live = Math.max(0, 1 - t / this.times.embers);
    const fire = Math.min(1, 0.25 + t * 12) * Math.exp(-Math.max(0, t - 0.15) * 1.35);
    const waver = 1 + 0.08 * Math.sin(t * 17 + a) * Math.min(1, t * 2);
    const lights = [F.light(`${key}/hand`, to, far * 3.4 * (0.6 + 0.4 * fire), 2.6 * fire * waver)];
    for (let i = 0; i < 3; i++) {
      const on = Math.max(0, Math.min(1, (t - 0.3) * 2)) * (1 - F.soft((t - 1.6 - i * 0.5) / 1.2)), turn = i * 2.1 + b;
      if (!on) { continue; }
      const at: Point = [to[0] + Math.cos(turn) * far * 0.5, to[1] + Math.sin(turn) * far * 0.45];
      lights.push(F.light(`${key}/burns/${i}`, at, 2.6, 0.55 * on * (1 + 0.12 * Math.sin(t * 9 + i * 2))));
    }
    if (live) { lights.push(F.light(`${key}/embers`, to, far * 1.25, 0.34 * live * F.soft(t / 0.5))); }
    return lights;
  }
  private static flung({ key, to, far }: Burst, t: number): Piece[] {
    const over: Piece[] = [];
    for (let i = 0; i < 64; i++) {
      const own = `${key}/flung/${i}`, big = i < 12, life = 0.55 + 1.5 * F.part(`${own}/long`) ** 2 + (big ? 1.1 : 0);
      if (t > life) { continue; }
      const now = this.place(own, t, far * 1.9), was = this.place(own, Math.max(0, t - 0.04), far * 1.9);
      over.push(F.streak({ at: [to[0] + now.at[0], to[1] + now.at[1]], up: 0 },
        [[was.at[0] - now.at[0], was.up - (was.at[1] - now.at[1])], [0, now.up]], { wide: big ? 0.085 : 0.042,
          heat: 1 - 0.85 * (t / life), much: Math.min(1, t * 14) * Math.min(1, (life - t) * 2.5) }));
    }
    return over;
  }
  // Where something flung out is after so long: up, down by its weight, once more up a little, and then it lies.
  private static place(key: string, s: number, far: number): Held {
    const [a, b] = F.own(key), turn = a / 32 * Math.PI, fast = (0.35 + b / 98.5) * far, { weight } = this;
    const rise = 3.2 + 4.6 * F.part(`${key}/up`), first = (rise + Math.sqrt(rise * rise + 0.8 * weight)) / weight;
    const next = s - first, on = next < 0 ? s : first + F.nears(next, 2.2) * 0.28;
    return { at: [Math.cos(turn) * fast * on, Math.sin(turn) * fast * on * 0.9], up: next < 0
      ? 0.4 + rise * s - weight * s * s / 2 : Math.max(0, rise * 0.3 * next - weight * next * next / 2) };
  }
}
