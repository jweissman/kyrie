import { Space, type V } from '../figure/space';
import { Coat, type Cut, type Hide } from './hide';
import type { Two } from './kinds';
import type { Limb } from './rig';

// The bones of a beast on two legs: its hips and chest, its neck, its head and its jaw, three lengths of tail, and three
// to an arm and to a leg, the left of each first.
export const TwoBone = { hips: 0, chest: 1, neck: 2, head: 3, jaw: 4, tail: 5, arm: 8, leg: 14 } as const;
const B = TwoBone;

// Where the joints of one are, from its measures.
export class TwoFrame {
  readonly hips: V;
  readonly waist: V;
  readonly ribs: V;
  readonly neck: V;
  readonly skull: V;
  readonly tail: readonly [V, V, V, V];
  readonly arms: readonly (readonly [V, V, V])[];
  readonly legs: readonly Limb[];
  // Whether it goes on its toes, its heel high behind it, as what has a tail and a snout does.
  readonly toes: boolean;
  constructor(readonly m: Two) {
    const { high, leg, neck, head, stoop, tail, wide, arm } = m, spine = high - leg - neck * 0.7 - head * 0.8;
    const up = (at: V, by: number, far: number): V => [at[0] + Math.sin(by) * far, 0, at[2] + Math.cos(by) * far];
    this.toes = tail > 0 && m.snout > 0.35;
    this.hips = [-Math.sin(stoop) * spine * 0.45, 0, leg];
    this.waist = up(this.hips, stoop * 0.35, spine * 0.3);
    this.ribs = up(this.waist, stoop * 0.8, spine * 0.4);
    this.neck = up(this.ribs, stoop * 1.25, spine * 0.3);
    this.skull = up(this.neck, stoop * 1.5 + 0.1, neck);
    const back: V = [this.hips[0] - m.deep * 0.35, 0, leg * 0.98];
    const one = up(back, -1.9, tail * 0.34), two = up(one, -1.75, tail * 0.33);
    this.tail = [back, one, two, up(two, -1.45, tail * 0.33)];
    this.arms = [-1, 1].map((s): readonly [V, V, V] => {
      const top: V = [this.neck[0] - m.deep * 0.06, s * wide * 0.46, this.neck[2] - m.deep * 0.16];
      const bend: V = [top[0] - arm * 0.02, top[1] + s * arm * 0.13, top[2] - arm * 0.5];
      return [top, bend, [bend[0] + arm * 0.05, bend[1] + s * arm * 0.05, bend[2] - arm * 0.46]];
    });
    this.legs = [-1, 1].map(s => this.leg(s));
  }
  private leg(side: number): Limb {
    const { leg, hips } = this.m, y = side * hips * 0.27, x = this.hips[0] * 0.5, heel = this.toes ? 0.22 : 0.09;
    return { first: B.leg + (side < 0 ? 0 : 3), bend: 1, places: [[this.hips[0], y, leg * 0.96], [x + leg * (this.toes ? 0.2 : 0.07), y, leg * 0.52],
      [x - leg * (this.toes ? 0.1 : 0.01), y, leg * heel], [x, y, 0]] };
  }
}

// A beast on two legs in the round: a trunk from its hips to its neck, or the bones of one; a head with a jaw; arms, legs
// and a tail; and what it wears and holds.
export class TwoMesh {
  constructor(private readonly hide: Hide, private readonly to: TwoFrame) {
    const { m } = to;
    if (m.bare) { this.bones(); } else { this.trunk(); }
    this.head();
    this.ears();
    this.horns();
    for (const side of [0, 1] as const) { this.arm(side); this.leg(to.legs[side]!); }
    if (m.tail) { this.tail(); }
    if (m.wears) { this.cloth(); }
    this.holds();
  }
  private trunk(): void {
    const { m: { wide, hips, girth, deep, belly, neck: long, limb, wears }, hips: low, waist, ribs, neck, skull } = this.to;
    const d = deep / 2, ink = wears === 'coat' ? Coat.wear : Coat.hide, thick = Math.min(wide * 0.2, limb * 6.2) * (long > 9 ? 0.8 : 1);
    // What is under a cloth is not made.
    const seat: readonly Cut[] = wears ? [] : [{ at: [low[0], 0, low[2] - hips * 0.2], w: hips * 0.3, d: d * 0.62, on: [B.hips], ink }];
    this.hide.tube([...seat, { at: low, w: hips * 0.5, d: d * 0.86, on: [B.hips], ink },
      { at: waist, w: girth * 0.47, d: d * 0.92, push: belly, on: [B.hips, B.chest, 0.5], ink },
      { at: ribs, w: (girth + wide) * 0.25, d, push: belly * 0.3, on: [B.chest], ink },
      { at: Space.between(ribs, neck, 0.66), w: wide * 0.47, d: d * 0.86, on: [B.chest], ink },
      { at: neck, w: wide * 0.3, d: d * 0.62, on: [B.chest], ink },
      { at: Space.between(neck, skull, 0.4), w: thick, d: thick, on: [B.chest, B.neck, 0.7] },
      { at: skull, w: thick * 0.92, d: thick, on: [B.neck, B.head, 0.6] }], { sides: 8, under: 0.25, ends: [!wears, false] });
  }
  // Nothing but bones: a backbone, hoops of ribs with the dark between them, and a basin.
  private bones(): void {
    const { hide, to: { hips, waist, ribs, neck, skull, m: { girth, deep, wide, hips: across } } } = this, d = deep / 2;
    const spine: readonly Cut[] = [{ at: hips, w: 2, on: [B.hips] }, { at: [waist[0] - 1, 0, waist[2]], w: 1.9, on: [B.hips, B.chest, 0.5] },
      { at: [ribs[0] - d * 0.6, 0, ribs[2]], w: 1.9, on: [B.chest] }, { at: neck, w: 1.9, on: [B.chest] }, { at: skull, w: 1.8, on: [B.neck] }];
    hide.tube(spine, { sides: 4 });
    for (let i = 0; i < 4; i++) {
      const at = Space.between(Space.between(waist, ribs, 0.5), neck, 0.06 + i * 0.25), w = [0.4, 0.49, 0.48, 0.36][i]! * girth, tall = d * 0.11;
      hide.tube([{ at: [at[0], 0, at[2] - tall], w, d: d * 0.86, on: [B.chest] }, { at: [at[0] + 0.3, 0, at[2] + tall], w: w * 0.97, d: d * 0.84, on: [B.chest] }],
        { sides: 8, ends: [false, false], under: 0 });
    }
    hide.tube([{ at: [hips[0], 0, hips[2] - 5], w: across * 0.2, d: 2.4, on: [B.hips] }, { at: [hips[0], 0, hips[2] + 2], w: across * 0.48, d: d * 0.55, on: [B.hips] }],
      { sides: 6, under: 0 });
    hide.tube([-1, 1].map((s): Cut => ({ at: [neck[0], s * wide * 0.46, neck[2] - 1], w: 1.5, on: [B.chest] })), { sides: 4 });
  }
  private on(along: number, over = 0, side = 0): V {
    const { skull, m: { head } } = this.to;
    return [skull[0] + along * head, side * head, skull[2] + over * head];
  }
  // The head lies forward of where the neck meets it, its face as far out as it is told.
  private head(): void {
    const { to: { m: { snout, jaw, head, bare } }, hide } = this, on = [B.head] as const, far = 0.44 + snout * 0.75;
    const cut = (along: number, over: number, w: number, d: number): Cut => ({ at: this.on(along, over), w: w * head, d: d * head, on });
    const thin = snout > 0.3 ? 0.17 + 0.06 * jaw : 0.3;
    hide.tube([cut(-0.36, 0.31, 0.28, 0.25), cut(0.1, 0.34, 0.43, 0.38), cut(0.27, 0.36, 0.39, 0.3),
      cut(far, 0.19, thin, thin * 0.68)], { sides: 8, start: 0.5, under: 0.3 });
    const low = 0.1 - jaw * 0.05, chin = far - 0.03 + jaw * 0.07;
    hide.tube([{ ...cut(0, low + 0.03, 0.3 + jaw * 0.06, 0.13), on: [B.jaw] }, { ...cut(chin, low - 0.03, thin * (0.8 + jaw * 0.35), 0.1 + jaw * 0.03), on: [B.jaw] }],
      { sides: 6, under: 0.3, ends: [false, true] });
    for (const side of [-1, 1]) {
      // Half way from the brow to the end of the face, upon the skin, where they are seen from over it.
      const out = snout > 0.3 ? 0.24 : 0.17, part = snout > 0.3 ? 0.22 : 0.5, [c, w, d] = [[0.36, 0.19], [0.39, thin], [0.3, thin * 0.68]].map(([p, q]) => p! + (q! - p!) * part);
      const at = this.on(0.27 + (far - 0.27) * part, c! + d! * Math.sqrt(1 - (out / w!) ** 2), side * out);
      hide.eye(at, [0.47 - thin * 0.68, side * out / w! * (bare ? 0.55 : 0.3), far - 0.27], head * (bare ? 0.12 : 0.09), { on: B.head, high: bare ? 1 : 0.5, lift: bare ? 1.1 : 0.5 });
      if (jaw > 0.9) { hide.spike(this.on(chin + 0.04, low + 0.02, side * 0.17), this.on(chin + 0.08, low + 0.24, side * 0.2), { w: head * 0.05, on: [B.jaw] }); }
    }
    if (snout < 0.3 && !bare) { hide.spike(this.on(0.36, 0.3), this.on(0.58 + snout * 1.6, 0.16), { w: head * 0.09, on, ink: Coat.hide, sides: 4 }); }
  }
  private ears(): void {
    const { ear, ears, head } = this.to.m, long = ear / head;
    if (!ear) { return; }
    for (const side of [-1, 1]) {
      const at = (along: number, over: number, out: number): V => this.on(along, over, side * out), up = ears === 'up';
      this.hide.flap([at(0.12, 0.34, 0.36), at(0.02, up ? 0.5 : 0.48, 0.38), at(-0.14 - long * (up ? 0.3 : 0.55), up ? 0.42 + long * 0.9 : 0.22, 0.38 + long * (up ? 0.35 : 0.8)),
        at(-0.08, 0.26, 0.38)], [[B.head]], { thick: head * 0.05, dark: 0.9 });
    }
  }
  private horns(): void {
    const { horn, head } = this.to.m, long = horn / head, on = [B.head] as const;
    for (const side of horn ? [-1, 1] : []) {
      this.hide.tube([[0, 0.62, 0.2], [-0.12, 0.72 + long * 0.4, 0.26 + long * 0.1], [-0.3 - long * 0.3, 0.72 + long * 0.75, 0.28 + long * 0.1]]
        .map(([a, o, s], i) => ({ at: this.on(a!, o, side * s!), w: head * [0.1, 0.075, 0.02][i]!, on, ink: Coat.horn })), { sides: 3, under: 0.2 });
    }
  }
  private arm(side: 0 | 1): void {
    const { to: { m: { limb, bare, wears }, arms }, hide } = this, [top, bend, hand] = arms[side]!, first = B.arm + side * 3;
    const t = bare ? 1.35 : limb * 3.1, ink = wears === 'coat' ? Coat.wear : Coat.hide, out = side ? 1 : -1;
    const knob = bare ? 1.35 : 1, [x, y, z] = hand, along = Space.unit(Space.from(bend, hand));
    hide.tube([{ at: [top[0], top[1] - out * t * 0.5, top[2] + t * 0.9], w: t * 0.9, on: [B.chest, first, 0.4], ink },
      { at: Space.between(top, bend, 0.3), w: t * (bare ? 1 : 1.45), on: [first], ink },
      { at: bend, w: t * 0.9 * knob, on: [first, first + 1, 0.5] }, { at: Space.between(bend, hand, 0.35), w: t * (bare ? 0.85 : 1.1), on: [first + 1] },
      { at: hand, w: t * 0.72 * knob, on: [first + 1, first + 2, 0.5] }], { sides: bare ? 4 : 5, under: 0, ends: [true, false] });
    const palm = bare ? 2 : limb * 3.1;
    hide.tube([{ at: hand, w: palm * 0.6, d: palm * 0.8, on: [first + 2] }, { at: [x + along[0] * palm * 2.2 + palm * 0.3, y, z + along[2] * palm * 2.2], w: palm * 0.6, d: palm * 1.05, on: [first + 2] }], { sides: 4, start: 0.5, under: 0, ends: [false, true] });
  }
  private leg({ first, places: [top, knee, heel, end] }: Limb): void {
    const { to: { m: { limb, bare, hips }, toes }, hide } = this, t = bare ? 1.5 : limb * 3.6, knob = bare ? 1.4 : 1;
    const thigh = bare ? t : Math.min(hips * 0.27, t * 1.75);
    hide.tube([{ at: [top[0], top[1], top[2] + t * 0.4], w: thigh * 0.95, d: thigh * 1.05, on: [B.hips, first, 0.5] },
      { at: Space.between(top, knee, 0.45), w: thigh * 0.94, d: thigh * 1.05, on: [first] }, { at: knee, w: t * 0.95 * knob, on: [first, first + 1, 0.5] },
      { at: Space.between(knee, heel, 0.35), w: t * (bare ? 0.9 : 1.08), on: [first + 1], push: -t * 0.15 },
      { at: heel, w: t * 0.62 * knob, on: [first + 1, first + 2, 0.5] }], { sides: bare ? 4 : 5, under: 0, ends: [false, false] });
    const on = [first + 2] as const, [x, y] = end, far = toes ? 2.2 : 2.7, f = bare ? 1.9 : limb * 3.4;
    if (toes) { hide.tube([{ at: heel, w: t * 0.6, on }, { at: [x - f * 0.2, y, f * 0.8], w: t * 0.56, on }], { sides: 4, under: 0, ends: [false, false] }); }
    hide.tube([{ at: [x - f * (toes ? 0.6 : 1), y, f * 0.75], w: f * 0.6, d: f * 0.72, on }, 
      { at: [x + f * far, y * 1.06, f * 0.34], w: f * 0.95, d: f * 0.34, on }], { sides: 4, start: 0.5, under: 0, ends: [!toes, true] });
  }
  private tail(): void {
    const { tail: places, m: { limb } } = this.to, on: readonly Cut['on'][] = [[B.hips], [B.tail, B.tail + 1, 0.5], [B.tail + 1, B.tail + 2, 0.5], [B.tail + 2]];
    this.hide.tube(places.map((at, i) => ({ at, w: limb * [5, 3.3, 2, 0.5][i]!, on: on[i]! })), { sides: limb < 1.5 ? 3 : 4 });
  }
  // A cloth about its hips.
  private cloth(): void {
    const { hips: low, waist, m: { high, hips, girth, deep, leg, wears, belly } } = this.to, ink = Coat.wear, d = deep / 2;
    const top = Space.between(low, waist, 0.4), fall = leg * (wears === 'coat' ? 0.3 : 0.36);
    this.hide.tube([{ at: [low[0], 0, low[2] - fall], w: hips * 0.62, d: d * 1.1, on: [B.hips], ink, dark: 0.8 },
      ...high > 90 ? [{ at: low, w: hips * 0.57, d: d * 1.04, on: [B.hips] as const, ink }] : [],
      { at: top, w: (hips * 0.3 + girth * 0.19) * 1.03, d: d * 0.92, push: belly * 0.4, on: [B.hips, B.chest, 0.8], ink, tilt: Math.PI / 2 }],
      { sides: 8, under: 0, ends: [false, false] });
  }
  // Across its palm, and told forward: with the forearm level, what it holds stands up.
  private holds(): void {
    const { m: { holds, high, limb, shield }, arms } = this.to, { hide } = this, grip = limb * 2;
    const palm = ([x, y, z]: V, side: number): V => [x + grip, y + side * 0.5, z - limb * 3.6];
    if (holds) {
      const [x, y, z] = palm(arms[1]![2], 1), on = [B.arm + 5] as const, at = (far: number, up = 0): V => [x + far * high, y, z + up * high];
      if (holds === 'club') {
        hide.tube([[-0.05, 0.016], [0.1, 0.018], [0.36, 0.044], [0.5, 0.032]].map(([far, w]) => ({ at: at(far!), w: w! * high, on, ink: Coat.wood })), { sides: 5, under: 0 });
      } else if (holds === 'spear') {
        hide.tube([{ at: at(-0.5), w: high * 0.011, on, ink: Coat.wood }, { at: at(0.62), w: high * 0.011, on, ink: Coat.wood }], { sides: 4, under: 0 });
        hide.tube([{ at: at(0.62), w: high * 0.02, d: high * 0.008, on }, { at: at(0.67), w: high * 0.028, d: high * 0.008, on }, { at: at(0.79), w: high * 0.002, on }], { sides: 4, ink: Coat.iron, under: 0 });
      } else if (holds === 'blade') {
        hide.tube([{ at: at(-0.05), w: high * 0.011, on, ink: Coat.wood }, { at: at(0.05), w: high * 0.011, on, ink: Coat.wood }], { sides: 4, under: 0 });
        hide.tube([{ at: at(0.05), w: high * 0.008, d: high * 0.024, on }, { at: at(0.34, 0.01), w: high * 0.007, d: high * 0.03, on }, { at: at(0.46, 0.035), w: high * 0.002, on }], { sides: 4, ink: Coat.iron, under: 0 });
      } else { hide.spike(at(0), at(0.02, -0.2), { w: high * 0.02, on, ink: Coat.wear }); }
    }
    if (shield) {
      const [x, y, z] = arms[0]![2], on = [B.arm + 1] as const, r = high * 0.13;
      hide.tube([{ at: [x, y - 2.5, z + 3], w: r, on, ink: Coat.wood }, { at: [x, y - 5, z + 3], w: r * 0.94, on, ink: Coat.wood }, { at: [x, y - 7, z + 3], w: r * 0.25, on, ink: Coat.iron }], { sides: 6, under: 0 });
    }
  }
}
