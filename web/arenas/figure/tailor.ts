import { Bare } from './bare';
import { Bone, Bones } from './bones';
import { Cloths } from './cloths';
import { Ink } from './inks';
import type { Corner, Hoop, Mesh } from './mesh';
import { Space, type V } from './space';

// How thick a limb is at a part of its way, and what it hangs on there.
export type Round = readonly [part: number, wide: number, deep: number, push: number, bones: Hoop['bones'],
  ink?: number];
// What a trunk leaves open for the rest to grow from: the ring at its foot, that at the neck, and the six corners
// about each arm, the left first.
export interface Trunk { foot: readonly number[]; collar: readonly number[]; sockets: readonly (readonly number[])[] }
// A ring of a skirt, by number, and how much wider it is than the legs need.
export type Hem = readonly [ring: number, ease: number];
// How a cloth is cut: how far it stands off the skin, and its colour.
export interface Cut { off: number; ink: number }

// The forms that the body and whatever is worn on it share, all on the joints at rest: a trunk, a limb, a skirt.
export class Tailor {
  readonly j = Bones.still;
  constructor(readonly by: Mesh) {}
  private static readonly rings = [[0.35, 10.6, 8.6, -1, [Bone.hips]], [1.1, 13.4, 9.4, -1, [Bone.hips]],
    [2.1, 11.4, 7.8, 0.3, [Bone.hips, Bone.chest, 0.4]], [3.95, 13.9, 10.3, 1.2, [Bone.chest]],
    [5.5, 13.4, 7.4, -0.4, [Bone.chest]], [6.85, 5.6, 5.6, -0.4, [Bone.chest, Bone.neck, 0.35]]] as const;
  // from: the first of its rings, 0 at the seat and 2 at the waist. below: the colour under the waist.
  trunk({ off, ink }: Cut, from = 0, below = ink): Trunk {
    const { by, j } = this;
    // The side that an arm hangs by is a little in its shade.
    const side = (way: V): number => 1 - 0.2 * Math.max(0, Math.abs(way[1]) - 0.55) / 0.45;
    const hoops = Tailor.rings.map(([part, w, d, push, bones], i) => {
      if (i < from) { return []; }
      const { at, r, f } = Bare.spine(j, part), more = off * (i === 5 ? 0.7 : 1);
      return by.hoop({ on: at, r, f, w: w + more, d: d + more, push, bones, ink: i < 2 ? below : ink,
        dark: i === 2 || i === 3 ? side : i === 5 ? () => 0.88 : undefined }, 8);
    });
    // Between the two upper rings the sides are left open, and the arms grow from the six corners about each opening.
    for (let i = from + 1; i < hoops.length; i++) { by.tube(hoops[i - 1]!, hoops[i]!, i === 4 ? [0, 3, 4, 7] : []); }
    const [low, high] = [hoops[3]!, hoops[4]!], of = (ring: number[],
      ...all: number[]): number[] => all.map(i => ring[i]!);
    const sockets = [[...of(high, 4, 3), ...of(low, 3, 4, 5), ...of(high, 5)],
      [...of(low, 0, 1), ...of(high, 1, 0, 7), ...of(low, 7)]];
    // Whatever is higher on the chest goes the further with the arm.
    const goes = [[0.4, 0.3, 0.12, 0.2, 0.12, 0.3], [0.2, 0.12, 0.3, 0.4, 0.3, 0.12]];
    for (const [s, socket] of sockets.entries()) {
      for (const [n, corner] of socket.entries()) { by.hang(corner, [Bone.chest, Bone.upper + s, goes[s]![n]!]); }
    }
    return { foot: hoops[from]!, collar: hoops[5]!, sockets };
  }
  // Rings about a limb from one joint to the next. inner: the way to the body, which is the darker side of it; start:
  // how far about its first corner is.
  limb([from, to]: readonly [V, V], front: V, rounds: readonly Round[],
    [inner, start]: readonly [V, number]): number[][] {
    const u = Space.unit(Space.from(from, to)), f = Space.square(front, u), r = Space.cross(u, f);
    const dark = (way: V): number => 1 - 0.24 * Math.max(0, Space.dot(way, inner));
    return rounds.map(([part, w, d, push, bones, ink = Ink.skin]) =>
      this.by.hoop({ on: Space.between(from, to, part), r, f, w, d, push, bones, ink, dark }, 6, start));
  }
  static inner(side: 0 | 1): V { return [0, side ? -1 : 1, 0]; }
  // An arm from its socket: some rings above the elbow, one at it, and some below. Gives the last of them.
  arm(side: 0 | 1, socket: readonly number[], above: readonly Round[], below: readonly Round[]): number[] {
    const { by } = this, { shoulder, elbow, hand, front } = this.j.arms[side], inner = [Tailor.inner(side), 0] as const;
    const rings = [[...socket], ...this.limb([shoulder, elbow], front, above, inner),
      ...this.limb([elbow, hand], front, below, inner)];
    for (let i = 1; i < rings.length; i++) { by.tube(rings[i - 1]!, rings[i]!); }
    return rings.at(-1)!;
  }
  // The usual rings of an arm in a cloth or in none: at the shoulder, the elbow, the fore-arm and the wrist.
  static sleeve(side: 0 | 1, { off, ink }: Cut): [Round[], Round[]] {
    const [upper, fore, palm] = [Bone.upper + side, Bone.fore + side, Bone.hand + side];
    return [[[0.16, 6 + off, 6.6 + off, 0, [Bone.chest, upper, 0.85], ink],
      [1, 4.3 + off, 4.4 + off, 0, [upper, fore, 0.5], ink]],
      [[0.3, 5 + off, 4.8 + off, 0, [fore], ink], [1, 2.8 + off, 2.5 + off, 0, [fore, palm, 0.5], ink]]];
  }
  // A leg to the ankle, so far off the skin: its thigh in one colour, and from over the knee in another;
  // and if in one, the thigh is thinner, since a skirt is over it.
  leg(side: 0 | 1, off: number, [over, under]: readonly [number, number]): void {
    const { top, knee, ankle, front } = this.j.legs[side], inner = [Tailor.inner(side), 0.5] as const;
    const [thigh, shin, foot] = [Bone.thigh + side, Bone.shin + side, Bone.foot + side],
      own = off + (over === under ? -1.6 : 0.7);
    this.limbs(this.limb([top, knee], front, [[0, 7.8 + own, 8.6 + own, 0, [Bone.hips, thigh, 0.7], over],
      [0.85, 5.3 + own, 5.6 + own, 0.2, [thigh, shin, 0.1], over]], inner));
    this.limbs([...this.limb([top, knee], front, [[0.85, 5.3 + off, 5.6 + off, 0.3, [thigh, shin, 0.1], under],
      [1, 4.9 + off, 5.2 + off, 0.4, [thigh, shin, 0.5], under]], inner),
      ...this.limb([knee, ankle], front, [[0.3, 5.5 + off, 5.9 + off, -1, [shin], under],
        [0.95, 3.1 + off, 3.4 + off, 0, [shin, foot, 0.4], under]], inner)]);
  }
  private limbs(rings: readonly (readonly number[])[]): void {
    for (let i = 1; i < rings.length; i++) { this.by.tube(rings[i - 1]!, rings[i]!); }
  }
  // A skirt from the waist down some of its rings (Cloths.skirt), in folds, each ring wider by so much than the legs
  // need. trim: the colour of a band along its foot.
  skirt(ink: number, hems: readonly Hem[], trim = ink): void {
    const { by, j } = this, { at, r, f } = Bare.spine(j, 2), last = hems.at(-1)!, before = hems.at(-2)!;
    const waist = this.folds(0, (right, ahead) => ({ on: at, ink, bones: [Bone.hips, Bone.chest, 0.3],
      at: Space.plus(Space.plus(at, r, right * 12.6), f, ahead * 9.2) }));
    const rings = [waist, ...hems.slice(0, -1).map(hem => this.hem(hem, ink))];
    // The band: from a little over the foot, where the skirt is between its last two rings.
    rings.push(this.hem(last, ink, before));
    this.limbs(rings);
    by.tube(this.hem(last, trim, before), this.hem(last, trim));
  }
  // Twelve corners about a skirt, every other one drawn in by so much.
  private folds(deep: number, corner: (right: number, before: number) => Omit<Corner, 'dark'>): number[] {
    return Array.from({ length: 12 }, (_, i) => {
      const t = i / 6 * Math.PI, out = i % 2 ? 1 - deep : 1 + deep * 0.3;
      return this.by.corner({ ...corner(Math.cos(t) * out, Math.sin(t) * out), dark: i % 2 ? 0.94 - deep * 1.4 : 1 });
    });
  }
  // One ring of it, or a fifth of the way from it to that above.
  private hem([k, ease]: Hem, ink: number, above?: Hem): number[] {
    const { j } = this, [up, wider] = above ?? [k, ease], part = above ? 0.2 : 0;
    const one = Cloths.ring(j, k), two = Cloths.ring(j, up), mix = (a: number, b: number): number => a + (b - a) * part;
    const high = mix(Cloths.skirt[k]!.high, Cloths.skirt[up]!.high), low = (44 - high) / 19;
    const on: V = [mix(one.ahead, two.ahead), mix(one.right, two.right), high];
    const [deep, wide] = [mix(one.deep + ease, two.deep + wider), mix(one.wide + ease, two.wide + wider)];
    return this.folds(0.08 + 0.05 * low, (right, before) => {
      const out: V = [before * deep, right * wide, 0];
      // Its foot lies as the floor does, and its upper part is as round as a body.
      return { at: Space.plus(on, out), on: Space.plus(on, out, 0.35 * low), ink,
        bones: [Bone.skirt + k, Bone.skirt + up, part] };
    });
  }
}
