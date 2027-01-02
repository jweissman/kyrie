import { SolidChance } from './solid-chance';
import type { Hung, Tube, V } from './solid-types';
import { Ways } from './solid-ways';

// What is long and round, bent through the places that it is told by, thicker and thinner, and in folds: a root, a
// bough, a trunk. seed: what its unevenness is taken from.
export class SolidTube {
  private readonly last: number;
  constructor(private readonly of: Tube, private readonly seed: number) { this.last = of.along.length - 1; }
  get hung(): Hung {
    const { last, of: { sides = 12, rings = 5, stuff, shade, aloft } } = this;
    return { many: [sides, last * rings], at: this.at.bind(this), about: this.middle.bind(this), stuff, aloft,
      ...shade && { shade } };
  }
  // The balls along it that it is known by, for the light about it.
  get balls(): { at: V; wide: number }[] {
    const { last } = this, many = last * 4;
    return Array.from({ length: many + 1 }, (_, i) => ({ at: this.middle(i / many), wide: this.wide(i / many)
      * 0.95 }));
  }
  private part(t: number): { i: number; f: number } {
    const s = Math.max(0, Math.min(this.last, t * this.last)), i = Math.min(this.last - 1, Math.floor(s));
    return { i, f: s - i };
  }
  private middle(t: number): V {
    const { i, f } = this.part(t), { last, of: { along } } = this;
    const four = [-1, 0, 1, 2].map(k => along[Math.max(0, Math.min(last, i + k))]!);
    return [SolidTube.smooth(four.map(p => p[0]), f), SolidTube.smooth(four.map(p => p[1]), f),
      SolidTube.smooth(four.map(p => p[2]), f)];
  }
  private wide(t: number): number {
    const { i, f } = this.part(t), { thick } = this.of;
    return thick[i]! + (thick[i + 1]! - thick[i]!) * f;
  }
  private at(a: number, t: number): V {
    const { seed, of: { lobes: [deep, folds] = [0, 1] } } = this, turn = a * 2 * Math.PI, m = this.middle(t);
    const way = Ways.unit(Ways.less(this.middle(t + 0.01), this.middle(t - 0.01)));
    const aside = Ways.unit(Ways.cross(Math.abs(way[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], way));
    const up = Ways.cross(way, aside), [c, s] = [Math.cos(turn), Math.sin(turn)];
    const out = this.wide(t) * (1 + deep * Math.sin(turn * folds + seed + t * 1.4)
      + deep * 0.6 * SolidChance.noise(c * 2 + seed, s * 2, t * 7));
    return [m[0] + (aside[0] * c + up[0] * s) * out, m[1] + (aside[1] * c + up[1] * s) * out,
      m[2] + (aside[2] * c + up[2] * s) * out];
  }
  // Through the second and the third of four numbers, and toward the others.
  private static smooth([a, b, c, d]: readonly number[], t: number): number {
    return b! + 0.5 * t * (c! - a! + t * (2 * a! - 5 * b! + 4 * c! - d! + t * (3 * (b! - c!) + d! - a!)));
  }
}
