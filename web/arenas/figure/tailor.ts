import { Bare } from './bare';
import { Bone, Bones } from './bones';
import { Cloths } from './cloths';
import { Ink } from './inks';
import type { Corner, Hoop, Mesh } from './mesh';
import { Panels } from './panels';
import { Space, type V } from './space';

// How thick a limb is at a part of its way, and what it hangs on there.
export type Round = readonly [part: number, wide: number, deep: number, push: number, bones: Hoop['bones'],
  ink?: number];
// What a trunk leaves open for the rest to grow from: the ring at its foot, and the six corners about each arm, the
// left first.
export interface Trunk { foot: readonly number[]; sockets: readonly (readonly number[])[] }
// An arm, from its socket: some rings above the elbow, one at it, and some below; and the part it is of.
export interface Sleeve { socket: readonly number[]; above: readonly Round[]; below: readonly Round[]; of: string }

// How a cloth is cut: how far it stands off the skin, and its colour.
export interface Cut { off: number; ink: number }

// The forms that the body and whatever is worn on it share, all on the joints at rest: a trunk, a limb, a skirt.
export class Tailor {
  readonly j = Bones.still;
  constructor(readonly by: Mesh, readonly fitted = false) {}
  private static readonly rings = [[0.35, 10.6, 8.6, -1, [Bone.hips]], [1.1, 13.4, 9.4, -1, [Bone.hips]],
    [2.1, 11.4, 7.8, 0.3, [Bone.hips, Bone.chest, 0.4]], [3.95, 14.46, 10.3, 1.2, [Bone.chest]],
    [5.5, 12.7, 7.4, -0.4, [Bone.chest]], [6.85, 5.6, 5.6, -0.4, [Bone.chest, Bone.neck, 0.35]]] as const;
  // The sides of the rings that a yoke lies over: about the neck, but for the throat; between the shoulder blades; and
  // the top and the back of either shoulder.
  static readonly yoke = { neck: [0, 3, 4, 5, 6, 7], back: [5, 6], arms: [[0, 4, 5], [2, 3, 4]] } as const;
  // from: the first of its rings, 0 at the seat and 2 at the waist. below: the colour under the waist.
  private hoops({ off, ink }: Cut, from: number, below = ink): number[][] {
    return Tailor.rings.map(([part, w, d, push, bones], i) => {
      if (i < from) { return []; }
      const { at, r, f } = Bare.spine(this.j, part), more = off * (i === 5 ? 0.7 : 1);
      return this.by.hoop({ on: at, r, f, w: w + more, d: d + more, push, bones, ink: i < 2 ? below : ink,
        // The side that an arm hangs by is a little in its shade.
        inner: [[0, 1, 0], i === 2 || i === 3 ? 0.2 : 0, true], dark: i === 5 ? 0.88 : 1 }, 8);
    });
  }
  private chest({ off, ink }: Cut, hoops: number[][], robe: boolean): number[] {
    const waist = hoops[2]!, chest = hoops[3]!, high = hoops[4]!;
    // Draw the cloth in below the ribs, then let it blouse over the belt. Tucks gather in its shadow.
    const ribs = [[2.34, 12.08, 8.45, 0.18, 0.79], [3.25, 12.36, 9.04, 0.42, 0.93]] as const;
    const rings = ribs.map(
      ([level, wide, deep, push, dark]) => {
        const { at, r, f } = Bare.spine(this.j, level);
        return this.by.hoop({ on: at, r, f, w: wide + off, d: deep + off, push,
          bones: [Bone.hips, Bone.chest, level < 3 ? 0.52 : 0.85], ink, dark }, 8);
      });
    for (const [i, ring] of rings.entries()) {
      for (const n of [1, 3, 5, 7]) {
        const p = this.by.told(ring[n]!);
        const twist = Math.sign(p.at[1]) * (i ? 0.22 : -0.34);
        p.at = Space.plus(p.at, [Math.sign(p.at[0]) * (i ? 0.52 : -0.28), twist, i ? 0.8 : -0.48]);
        p.dark = i ? 0.97 : 0.67;
      }
    }
    if (robe || ink !== Ink.cloth) { return new Panels(this.by).front([waist, ...rings, chest, high], !robe); }
    this.limbs([waist, ...rings, chest]);
    return [];
  }
  // The six corners about either arm, the left first. Whatever is higher on the chest goes the further with the arm.
  private sockets(low: readonly number[], high: readonly number[]): number[][] {
    const goes = [[0.8, 0.6, 0.24, 0.4, 0.24, 0.6], [0.4, 0.24, 0.6, 0.8, 0.6, 0.24]];
    const all = [[high[4], high[3], low[3], low[4], low[5], high[5]],
      [low[0], low[1], high[1], high[0], high[7], low[7]]]
      .map(socket => socket.map(i => i!));
    for (const [s, socket] of all.entries()) {
      for (const [n, corner] of socket.entries()) { this.by.hang(corner, [Bone.chest, Bone.joint + s, goes[s]![n]!]); }
    }
    return all;
  }
  // The collarbone sweeps out from the hollow at the throat. The pectoral and the
  // shoulder blade meet the arm lower down, with a recess between them at the armpit.
  private chestWall(low: number[], high: number[]): void {
    for (const i of [0, 1, 3, 4, 5, 7]) {
      const side = i % 4 === 0, front = i < 4;
      const below = this.by.told(low[i]!), above = this.by.told(high[i]!);
      const [x, y, z] = below.at, [a, b, c] = above.at;
      const width = side ? (this.fitted ? 0.78 : 0.93) : 0.97;
      below.at = [x + (side ? 0 : front ? 0.56 : -0.35), y * width, z - (side ? 2.24 : 0.68)];
      above.at = [a, b * (side ? this.fitted ? 1.045 : 1.2 : 1), c + (side ? 0.76 : front ? -0.64 : -0.35)];
      below.dark = side ? 0.62 : front ? 1.04 : 0.94;
    }
  }
  // of: the part it is of.
  trunk(cut: Cut, of: string, from = 0, below = cut.ink): Trunk {
    const { by } = this, hoops = this.hoops(cut, from, below), { neck, back } = Tailor.yoke,
      [low, high, collar] = hoops.slice(3);
    if (this.fitted || of === 'trunk') { this.chestWall(low!, high!); }
    const robe = of === 'fitted robe';
    if (of === 'trunk') {
      const sternum = by.told(low![2]!);
      sternum.at = Space.plus(sternum.at, [-0.94, 0, -1.12]);
    }
    if (this.fitted || of === 'trunk') {
      const throat = by.told(high![2]!);
      throat.at = Space.plus(throat.at, [1.24, 0, -2.36]);
    }
    const cuts = this.fitted ? this.chest(cut, hoops, robe) : [];
    if (!this.fitted) {
      for (let i = from + 1; i < 4; i++) { by.tube(hoops[i - 1]!, hoops[i]!); }
    }
    // Between the two upper rings the sides are left open, and the arms grow from the six corners about each opening.
    if (!cuts.length) { by.tube(low!, high!, [1, 2]); }
    const sockets = this.sockets(low!, high!);
    const trim = this.fitted ? this.collar(high!, collar!, cut.ink, robe) : undefined;
    const facing = trim?.outer ?? collar!;
    if (cuts.length) { new Panels(by).finish(high!, facing, cuts, !robe); }
    else { by.tube(high!, facing, [1, 2]); }
    if (trim) { by.tube(trim.inner, collar!, [1, 2]); }
    by.within(`${of}.under`, () => {
      by.tube(low!, high!, back);
      by.tube(high!, facing, neck);
      if (trim) { by.tube(trim.inner, collar!, neck); }
    });
    return { foot: hoops[from]!, sockets };
  }
  // Set the facing into the chest itself. The fold follows the clavicle and the
  // outside of the neck, even when the head turns away from the shoulder.
  private collar(high: number[], neck: number[], ink: number, robe: boolean): { inner: number[]; outer: number[] } {
    const { by } = this, edging = ink === Ink.cloth ? Ink.trim : Ink.steel;
    const outer = neck.map((n, i) => {
      const p = by.told(n), q = by.told(high[i]!);
      p.ink = edging;
      const front = i === 2, t = front ? 0.88 : i === 1 || i === 3 ? 0.38 : 0.32;
      const at = Space.plus(Space.between(p.at, q.at, t), Space.up, 0.16);
      return by.corner({ ...p, at, ink: robe && front ? edging : ink, dark: 0.62 });
    });
    const inner = outer.map(n => by.corner({ ...by.told(n), ink: edging, dark: 1.08 }));
    return { inner, outer };
  }
  // A cloth that lies on the shoulders of a coat: the coat's own corners there, on the same bones, so much further out;
  // and down the arms a little. throat: whether it goes round the throat too. Gives its ring at the neck, and that at
  // the shoulder blades.
  over({ off, ink }: Cut, throat: boolean): { collar: number[]; blades: number[] } {
    const { by } = this, [low, high, collar] = this.hoops({ off, ink }, 3).slice(3), { neck, back, arms } = Tailor.yoke;
    const sockets = this.sockets(low!, high!);
    for (const i of [0, 4]) {
      const p = by.told(high![i]!);
      p.at = Space.plus(p.at, [0, Math.sign(p.at[1]) * 0.74, 1.03]);
    }
    by.tube(high!, collar!, throat ? undefined : neck);
    by.tube(low!, high!, back);
    for (const side of [0, 1] as const) {
      const { shoulder, elbow, front } = this.j.arms[side], upper = Bone.upper + side, joint = Bone.joint + side;
      const [cap, edge] = this.limb([shoulder, elbow], front, [
        [0.046, 4.74 + off, 5.44 + off, 0, [Bone.chest, joint, 0.88], ink],
        [0.342, 5.43 + off, 5.85 + off, 0, [joint, upper, 0.36], ink],
      ], [Tailor.inner(side), 0]) as [number[], number[]];
      // Tuck the crest in beside the shoulder, then let the edge fall over it.
      // The front corner leaves room for a sleeve brought across the body.
      const pole = side ? 3 : 0, sign = side ? 1 : -1, top = by.told(cap[pole]!), end = by.told(edge[pole]!);
      top.at = Space.plus(top.at, [0, -sign * 1.43, -0.25]);
      end.at = Space.plus(end.at, [0, -sign * 0.75, -1.46]);
      for (const i of edge) { const v = by.told(i); v.dark = (v.dark ?? 1) * 0.75; }
      for (const i of [(pole + 5) % 6, (pole + 1) % 6]) {
        const p = by.told(cap[i]!), q = by.told(edge[i]!);
        p.at = Space.plus(p.at, [0, 0, 0.19]);
        q.at = Space.plus(q.at, [q.at[0] > 0 ? 0.85 : 0, -sign * 0.14, -0.25]);
      }
      by.tube(sockets[side]!, cap, arms[side]);
      by.tube(cap, edge, arms[side]);
    }
    return { collar: collar!, blades: low! };
  }
  // Rings about a limb from one joint to the next. inner: the way to the body, which is the darker side of it; start:
  // how far about its first corner is.
  limb([from, to]: readonly [V, V], front: V, rounds: readonly Round[],
    [inner, start]: readonly [V, number]): number[][] {
    const u = Space.unit(Space.from(from, to)), f = Space.square(front, u), r = Space.cross(u, f);
    
    return rounds.map(([part, w, d, push, bones, ink = Ink.skin]) =>
      this.by.hoop({ on: Space.between(from, to, part), r, f, w, d, push, bones, ink, inner: [inner, 0.24] }, 6,
      start));
  }
  static inner(side: 0 | 1): V { return [0, side ? -1 : 1, 0]; }
  // Gives the last of its rings.
  arm(side: 0 | 1, { socket, above, below, of }: Sleeve): number[] {
    const { by } = this, { shoulder, elbow, hand, front } = this.j.arms[side], inner = [Tailor.inner(side), 0] as const;
    if (this.fitted) { above = this.shoulder(side, above); }
    const rings = [...this.limb([shoulder, elbow], front, above, inner),
      ...this.limb([elbow, hand], front, below, inner)];
    if (this.fitted || of === 'trunk') { this.cap(side, rings[0]!, this.fitted ? rings[1] : undefined); }
    const hid: readonly number[] = Tailor.yoke.arms[side];
    by.within(Tailor.mid(of), () => { by.tube(socket, rings[0]!,
          [0, 1, 2, 3, 4, 5].filter(n => !hid.includes(n))); });
    by.within(`${of}.under`, () => { by.tube(socket, rings[0]!, hid); });
    // A coat provides its own visible undersleeve, joined at the coat's edge.
    if (this.fitted) { by.within(Tailor.mid(of), () => this.limbs(rings)); } else { this.limbs(rings); }
    return rings.at(-1)!;
  }
  // The deltoid rises over the outer arm. The inside of the same section drops
  // into the armpit. Keep the crest nearer the chest as the arm turns.
  private cap(side: 0 | 1, ring: number[], arm?: number[]): void {
    for (const [i, n] of ring.entries()) {
      const p = this.by.told(n), [x, y, z] = p.at;
      const out = Math.abs(i - (side ? 3 : 0)), k = Math.min(out, 6 - out);
      const lift = arm ? [0.22, -0.18, -2.84, -5.46] : [-1.07, 3.12, -0.8, -2.62];
      const inset = (arm ? [1.94, 0.89, -1.24, -2.14] : [0.97, 0.11, -1.48, -2.14])[k]!;
      p.at = [x * (k === 1 ? arm ? 1.08 : 0.74 : 1), y - Math.sign(y) * inset, z + lift[k]!];
      p.bones = [Bone.chest, Bone.joint + side, k === 3 ? 0.46 : k === 2 ? 0.65 : 0.87];
      if (arm) {
        const q = this.by.told(arm[i]!);
        q.at = Space.plus(q.at, [0, Math.sign(y) * [-0.38, -0.03, 1.22, 2.35][k]!, [0.36, 0, -1.32, -3.74][k]!]);
      }
    }
  }
  // What a coat hides of a tunic that is under it is a part of its own.
  static mid(of: string): string { return of.endsWith('tunic') ? of + '.mid' : of; }
  private shoulder(side: 0 | 1, above: readonly Round[]): Round[] {
    const [, w, d, , joint, ink] = above[0]!, [, ...rest] = above;
    const cap: Round = [0.016, w * 0.75, d * 0.7, -0.13, joint, ink];
    const arm: Round = [0.194, w * 0.84, d * 0.778, -0.12, [Bone.joint + side, Bone.upper + side, 0.2], ink];
    return [cap, arm, ...rest];
  }
  // The usual rings of an arm in a cloth or in none: at the shoulder, the elbow, the fore-arm and the wrist.
  static sleeve(side: 0 | 1, { off, ink }: Cut, fitted = false): Pick<Sleeve, 'above' | 'below'> {
    const [upper, fore, palm, joint] = [Bone.upper + side, Bone.fore + side, Bone.hand + side, Bone.joint + side];
    return { above: [fitted || ink === Ink.skin ? [0.16, 6 + off, 6.6 + off, 0, [joint], ink]
      : [0.13, 4.46 + off, 5.18 + off, 0, [Bone.chest, joint, 0.9], ink],
      fitted ? [0.59, 4.6 + off, 5.06 + off, 0.14, [joint, upper, 0.71], ink]
        : [0.5, 4.8 + off, 5.46 + off, 0, [joint, upper, 0.4], ink],
      [1, 3.96 + off, 4.22 + off, 0, [upper, fore, 0.5], ink]],
      below: [fitted ? [0.26, 4.22 + off, 4.57 + off, 0.05, [fore], ink]
        : [0.25, 4.55 + off, 4.67 + off, -0.18, [fore], ink],
        [1, 2.8 + off, 2.5 + off, 0, [fore, palm, 0.5], ink]] };
  }
  // A leg to the ankle, so far off the skin: its thigh in one colour, and from over the knee in another;
  // and if in one, the thigh is thinner, since a skirt is over it.
  leg(side: 0 | 1, off: number, [over, under]: readonly [number, number]): void {
    const { top, knee, ankle, front } = this.j.legs[side], inner = [Tailor.inner(side), 0.5] as const;
    const [thigh, shin, foot] = [Bone.thigh + side, Bone.shin + side, Bone.foot + side],
      own = off - 1.6;
    if (over !== under) {
      // The cloth ends at the belly of the quadriceps. The knee sits ahead
      // of the calf, with the mass of the calf high on the back of the shin.
      const [hip, muscle, cap] = this.limb([top, knee], front, [
        [0, 6.45, 7.25, 0, [Bone.hips, thigh, 0.7], over], [0.46, 6.32, 6.84, 0.63, [thigh], over],
        [0.98, 4.43, 4.95, 0.64, [thigh, shin, 0.46], under]], inner);
      this.by.tube(hip!, muscle!);
      this.limbs([muscle!.map(n => this.by.corner({ ...this.by.told(n), ink: under })), cap!,
        ...this.limb([knee, ankle], front, [[0.31, 5.1, 5.81, -1.15, [shin], under],
          [0.95, 3.1, 3.4, 0, [shin, foot, 0.4], under]], inner)]);
      return;
    }
    this.limbs(this.limb([top, knee], front, [[0, 7.8 + own, 8.6 + own, 0, [Bone.hips, thigh, 0.7], over],
      [0.85, 5.3 + own, 5.6 + own, 0.2, [thigh, shin, 0.1], over]], inner));
    this.limbs([...this.limb([top, knee], front, [[0.85, 5.3 + off, 5.6 + off, 0.3, [thigh, shin, 0.1], under],
      [1, 4.9 + off, 5.2 + off, 0.4, [thigh, shin, 0.5], under]], inner),
      ...this.limb([knee, ankle], front, [[0.3, 5.5 + off, 5.9 + off, -1, [shin], under],
        [0.95, 3.1 + off, 3.4 + off, 0, [shin, foot, 0.4], under]], inner)]);
  }
  limbs(rings: readonly (readonly number[])[]): void {
    for (let i = 1; i < rings.length; i++) { this.by.tube(rings[i - 1]!, rings[i]!); }
  }
  // A skirt from the waist down some of its rings, by number (Cloths.skirt), in folds. trim: the colour of a band along
  // its foot.
  skirt(ink: number, hems: readonly number[], trim = ink, of = ''): void {
    const { by, j } = this, { at, r, f } = Bare.spine(j, 2), last = hems.at(-1)!, before = hems.at(-2);
    const waist = this.folds(0, (right, ahead) => ({ on: at, ink, bones: [Bone.hips, Bone.chest, 0.3],
      at: Space.plus(Space.plus(at, r, right * 12.6), f, ahead * 9.2) }));
    const rings = [waist, ...hems.slice(0, -1).map(hem => this.hem(hem, ink))];
    if (this.fitted) {
      const hip = this.folds(0.05, (right, before) => {
        const on: V = [-0.6, 0, 54.5 + 0.8 * right * before];
        const size = of || hems.length === 3 ? 1 : 1.16;
        const p = Space.plus(on, [before * 10.6 * size, right * 14.8 * size, 0]);
        return { at: p, on, ink, bones: [Bone.hips, Bone.skirt + hems[0]!, 0.43] };
      });
      rings.splice(1, 0, hip);
    }
    // The band: from a little over the foot, where the skirt is between its last two rings. A skirt of one has none.
    rings.push(this.hem(last, ink, before));
    if (of) {
      const n = this.fitted ? 2 : 1;
      by.within(Tailor.mid(of), () => { this.limbs(rings.splice(0, n + 1, rings[n]!)); });
    }
    if (this.fitted && hems.length === 3) { this.panels(rings, trim); return; }
    this.limbs(rings);
    if (before === undefined) { return; }
    by.tube(this.hem(last, trim, before), this.hem(last, trim));
  }
  private panels(rings: number[][], trim: number): void {
    const { by } = this, panels = new Panels(by), cuts = panels.front(rings, false, true);
    const edge = this.hem(2, trim, 1), bottom = this.hem(2, trim);
    by.tube(edge, bottom, [0, 1, 4, 5, 6, 7, 8, 9, 10, 11]);
    panels.finish(edge, bottom, cuts.map(n => by.corner({ ...by.told(n), ink: trim })), false);
  }
  // Only the last handbreadth of the shirt shows below a coat. Hang it from
  // the very same twelve points, including their weights as the knee rises.
  lining(long: boolean): void {
    const top = this.hem(4, Ink.cloth);
    for (const i of top) { const v = this.by.told(i); v.dark = (v.dark ?? 1) * 0.62; }
    if (long) {
      this.panels([top, this.hem(1, Ink.cloth), this.hem(2, Ink.cloth, 1)], Ink.trim);
      return;
    }
    this.by.tube(top, this.hem(3, Ink.cloth, 4));
    this.by.tube(this.hem(3, Ink.trim, 4), this.hem(3, Ink.trim));
  }
  // Twelve corners about a skirt, every other one drawn in by so much. Lower down it is squarer than an ellipse, having
  // two legs in it and not one.
  private folds(deep: number, corner: (right: number, before: number) => Omit<Corner, 'dark'>): number[] {
    return Array.from({ length: 12 }, (_, i) => {
      const t = i / 6 * Math.PI, out = i % 2 ? 1 - deep : 1 + deep * 0.3, [right, before] = [Math.cos(t), Math.sin(t)]
        .map(n => Math.sign(n) * Math.abs(n) ** (deep ? 0.62 : 1)) as [number, number];
      const dark = i % 2 ? 0.94 - deep * (this.fitted ? 4.1 : 1.4) : this.fitted ? 1.06 : 1;
      return this.by.corner({ ...corner(right * out, before * out), dark });
    });
  }
  // One ring of it, or a fifth of the way from it to that above.
  private hem(k: number, ink: number, up = k): number[] {
    const { j } = this, part = up === k ? 0 : 0.2, [one, two] = [Cloths.ring(j, k), Cloths.ring(j, up)];
    const own = Cloths.between(one, two, part), high = Space.between([0, 0, Cloths.skirt[k]!.high],
      [0, 0, Cloths.skirt[up]!.high], part)[2];
    const low = (44 - high) / 19, on: V = [own.ahead, own.right, high];
    return this.folds(0.044 + 0.04 * Math.max(0, low), (right, before) => {
      const taper = this.fitted && k === 0 ? 0.92 : 1;
      const lift = this.fitted ? 1.5 * (before - right * 0.52) - 1.44 * Math.abs(right) : 0;
      const edge = this.fitted && k === 4 ? 1.052 : 1;
      const out: V = [before * own.deep * edge, right * own.wide * (k === 2 ? 1 : 0.94) * taper, lift];
      // Its foot lies as the floor does, and its upper part is as round as a body.
      return { at: Space.plus(on, out), on: Space.plus(on, out, 0.35 * Math.max(0, low)), ink,
        bones: [Bone.skirt + k, Bone.skirt + up, part] };
    });
  }
}
