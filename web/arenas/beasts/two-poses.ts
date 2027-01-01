import type { Jointed } from '../figure/jointed';
import { Rig, type Moved } from './rig';
import { TwoBow, type Drawn } from './two-bow';
import { TwoBone as B, type TwoFrame } from './two-frame';
import { Wings, type Spread } from './wings';

// An arm: swung forward, held out, bent at the elbow, and the hand turned at its wrist.
// whirl: what it holds is level, and so far about.
interface Arm { swing: number; out?: number; bend?: number; hand?: number; whirl?: number }
// How it holds itself at a moment. lean, twist: of its chest; steps: where its feet are from where they rest.
interface Held { root?: Moved; lean?: number; twist?: number; head?: number; look?: number; jaw?: number; wag?:
  number; when?: number; bow?: Drawn; arms: readonly [Arm, Arm];
  feet: readonly (readonly [ahead: number, up: number, tip?: number])[]; wings?: Spread }

// A beast on two legs as it stands, goes, runs, strikes, shrinks back and falls.
export class TwoPoses {
  private readonly bow?: TwoBow;
  get joints(): Jointed { return this.to.joints; }
  constructor(private readonly to: TwoFrame) { this.bow = to.m.holds === 'bow' ? new TwoBow(to) : undefined; }
  get strides(): readonly [walk: number, run: number] { const { leg } = this.to.m; return [leg * 0.0155, leg * 0.03]; }
  // How it carries what it holds as it goes: a club over its shoulder, a spear upright, a blade before it.
  private get carried(): Arm {
    const { holds } = this.to.m;
    return holds === 'club' ? { swing: 0.35, out: 0.06, bend: 2.15 } : holds === 'spear'
      ? { swing: 0.1, out: 0.12, bend: 1.4 }
      : holds === 'sling' ? { swing: 0.05, out: 0.1, bend: 0.2, hand: -1.5 }
      : holds === 'blade' ? { swing: 0.05, out: 0.14, bend: 1.05 } : { swing: 0.1, bend: 0.35 };
  }
  private row({ root = Rig.still, lean = 0, twist = 0, head = 0, look = 0, jaw = 0, wag = 0.15, when = 0, arms,
    feet, bow, wings = { up: -0.15 + 0.06 * Math.sin(when), raised: 0.75 } }: Held): Float32Array {
    const rig = new Rig(), { to } = this;
    rig.hang(B.hips, root, to.hips, { aside: -twist * 0.35 });
    rig.hang(B.chest, B.hips, to.waist, { lift: -lean, aside: twist });
    rig.hang(B.neck, B.chest, to.neck, { lift: lean * 0.4, aside: (look - twist) * 0.4 });
    rig.hang(B.head, B.neck, to.skull, { lift: lean * 0.5 + head, aside: (look - twist) * 0.5 });
    rig.hang(B.jaw, B.head, to.skull, { lift: -jaw });
    for (let i = 0; i < 3; i++) { rig.hang(B.tail + i, i ? B.tail + i - 1 : B.hips, to.tail[i]!,
      { aside: wag * Math.sin(when - i * 0.9), lift: 0.04 }); }
    for (const [i, { swing, out = 0, bend = 0, hand = 0, whirl }] of arms.entries()) {
      const first = B.arm + i * 3, [top, elbow, wrist] = to.arms[i]!, side = i ? 1 : -1;
      rig.hang(first, B.chest, top, { lift: swing + this.to.m.stoop * 0.4, over: -out * side });
      rig.hang(first + 1, first, elbow, { lift: bend });
      const fore = rig.of(first + 1), [x, y, z] = Rig.put(fore, wrist);
      if (whirl === undefined) { rig.hang(first + 2, first + 1, wrist, { lift: hand }); continue; }
      rig.set(first + 2, Rig.turned(wrist, { aside: whirl, lift: 0.1 }, [x - wrist[0], y - wrist[1], z - wrist[2]]));
    }
    Wings.hold(rig, rig.of(B.chest), to.wing, [to.m, wings]);
    if (bow) { this.bow?.draws(rig, bow); } else { this.bow?.rests(rig); }
    for (const [i, limb] of to.legs.entries()) {
      const [ahead, up, tip = 0] = feet[i]!;
      rig.reach(limb, rig.of(B.hips), { at: [limb.places[3][0] + ahead, up], tip });
    }
    return rig.rows;
  }
  private moved(lean: number, [ahead, up]: readonly [number, number], over = 0): Moved {
    return Rig.turned(this.to.hips, { lift: -lean, over }, [ahead, 0, up]);
  }
  private static goes(at: number, stands: number, far: number, high: number): readonly [number, number, number] {
    const t = ((at % 1) + 1) % 1;
    if (t < stands) { const u = t / stands; return [far * (0.5 - u), 0,
      0.14 * Math.max(0, 1 - u * 5) - 0.3 * Math.max(0, u - 0.65)]; }
    const u = (t - stands) / (1 - stands), s = Math.sin(Math.PI * u), ease = u * u * (3 - 2 * u);
    return [far * (ease - 0.5), high * s, -0.7 * s * (1 - u) - 0.1 * (1 - u) + 0.14 * u];
  }
  private going(part: number, [stands, goes, high, lean]: readonly [number, number, number, number]): Float32Array {
    const { leg, hips, holds } = this.to.m, t = part * 2 * Math.PI, far = goes * 100 * stands, s = Math.sin(t),
      c = Math.cos(t), big = lean > 0.15;
    const own = this.carried, loose = big ? 0.6 : 0.42, hang = big ? -0.25 : 0, drop = leg * (big ? 0.07 : 0.035);
    const right: Arm = holds && holds !== 'bow' ? { ...own, swing: own.swing + 0.1 * c }
      : { swing: hang + loose * c, out: 0.05, bend: big ? 0.9 : 0.3 };
    return this.row({ root: this.moved(0, [0, -drop + leg * (big ? 0.06 : 0.025) * Math.sin(2 * t - 0.6)],
      0.035 * s * hips / 30), lean: lean + 0.02 * Math.sin(2 * t), twist: 0.14 * c,
      wag: 0.22, when: t, ...big && { wings: { up: -0.25 + 0.4 * s, hand: 0.3 * c, raised: 0.45 } },
        arms: [{ swing: hang - loose * c, out: 0.05, bend: big ? 0.9 : 0.3 }, right],
      feet: [TwoPoses.goes(part, stands, far, leg * high), TwoPoses.goes(part + 0.5, stands, far, leg * high)] });
  }
  walk(part: number): Float32Array { return this.going(part, [0.6, this.strides[0], 0.13, 0.04]); }
  run(part: number): Float32Array { return this.going(part, [0.38, this.strides[1], 0.34, 0.24]); }
  private static readonly stands = [[-2, 0], [2.5, 0]] as const;
  still(part: number): Float32Array {
    const t = part * 2 * Math.PI, c = Math.sin(t), { leg } = this.to.m, own = this.carried;
    return this.row({ root: this.moved(0, [0, -leg * 0.02 + 0.3 * c]), lean: 0.02 * c, look: 0.18 * Math.sin(t) ** 3,
      when: t, arms: [{ swing: 0.08 + 0.02 * c, out: 0.05, bend: 0.3 },
      { ...own, swing: own.swing + 0.02 * c }], feet: TwoPoses.stands });
  }
  // The arm that strikes, so far drawn back and so far home, and for the rest as it carries what it holds.
  private struck(back: number, home: number): Arm {
    const { carried: own, to: { m: { blow } } } = this, still = 1 - Math.max(back, home);
    if (blow === 'bite') { return own; }
    const [b, h]: readonly [Required<Omit<Arm, 'whirl'>>, Required<Omit<Arm, 'whirl'>>] = blow === 'thrust'
      ? [{ swing: -0.75, out: 0.1, bend: 1.35, hand: -0.6 }, { swing: 1.15, out: 0.1, bend: 0.25, hand: -1.4 }]
      : [{ swing: 2.7, out: 0.25, bend: 1.25, hand: 0.2 }, { swing: 0.75, out: 0, bend: 0.25, hand: -0.35 }];
    const mixed = (['swing', 'out', 'bend',
      'hand'] as const).map(k => b[k] * back + h[k] * home + (own[k] ?? 0) * still);
    return { swing: mixed[0]!, out: mixed[1]!, bend: mixed[2]!, hand: mixed[3]! };
  }
  strike(part: number): Float32Array {
    const back = Rig.eased(part, 0, 0.32) * (1 - Rig.eased(part, 0.36, 0.52));
    const home = Rig.eased(part, 0.38, 0.52) * (1 - Rig.eased(part, 0.64, 1)), { leg } = this.to.m;
    const arm = this.struck(back, home);
    return this.row({ root: this.moved(0, [leg * (-0.06 * back + 0.2 * home), -leg * (0.04 * back + 0.1 * home)]),
      lean: -0.16 * back + 0.38 * home, twist: 0.35 * back - 0.4 * home, look: 0,
      wings: { up: -0.15 - 0.45 * back + 0.5 * home, raised: 0.75 - 0.45 * Math.max(back, home) },
      jaw: 0.3 * home, arms: [{ swing: 0.5 * back - 0.35 * home, out: 0.1, bend: 0.7 }, arm],
        feet: [[leg * (0.1 * back + 0.34 * home), 0], [-leg * 0.12, 0, -0.25 * home]] });
  }
  // Its hand over its head, and what hangs from that going round.
  get whirl(): ((part: number) => Float32Array) | undefined { return this.to.m.holds === 'sling'
    ? this.whirls.bind(this) : undefined; }
  private whirls(part: number): Float32Array {
    const { leg } = this.to.m, t = part * 2 * Math.PI;
    return this.row({ root: this.moved(0, [0, -leg * 0.03]), lean: -0.06, twist: 0.2 + 0.06 * Math.sin(t),
      arms: [{ swing: 0.7, out: 0.15, bend: 0.6 },
      { swing: 2.5, out: 0.2, bend: 0.5, whirl: t }], feet: [[leg * 0.16, 0], [-leg * 0.16, 0]] });
  }
  // The bow goes up, side on to whoever it is for; the string is drawn to its cheek and held, its arms not quite
  // still.
  get draws(): ((part: number) => Float32Array) | undefined { return this.bow && this.drawn.bind(this); }
  private drawn(part: number): Float32Array {
    const held = Rig.eased(part, 0.72, 0.8), up = Rig.eased(part, 0, 0.34);
    return this.aims(up, { up: up + 0.012 * held * Math.sin(part * 60), hand: Rig.eased(part, 0.04, 0.34),
      pull: Rig.eased(part, 0.34, 0.72), arrow: part > 0.08 });
  }
  // The string is let go, the hand that drew it stays back, and the bow comes down.
  get looses(): ((part: number) => Float32Array) | undefined { return this.bow && this.loosed.bind(this); }
  private loosed(part: number): Float32Array {
    const up = 1 - Rig.eased(part, 0.45, 1);
    return this.aims(up, { up, hand: 1 - Rig.eased(part, 0, 0.5), pull: part ? 0 : 1 });
  }
  private aims(up: number, bow: Drawn): Float32Array {
    const { leg } = this.to.m, twist = 1.15 * up;
    return this.row({ root: this.moved(0, [0, -leg * 0.05 * up]), lean: -0.05 * up, twist, look: twist * 0.28, bow,
      arms: [{ swing: 0.08, out: 0.05, bend: 0.3 }, { swing: 0.1, out: 0.1, bend: 0.5 }],
      feet: [[leg * 0.22 * up, 0], [-leg * 0.24 * up, 0]] });
  }
  hurt(): Float32Array {
    const { leg } = this.to.m;
    return this.row({ root: this.moved(-0.1, [-leg * 0.12, -leg * 0.07]), lean: -0.2, twist: 0.35, head: -0.35,
      arms: [{ swing: 0.9, out: 0.3, bend: 1.2 }, { swing: 0.2, out: 0.5, bend: 0.9 }],
      feet: [[leg * 0.16, 0], [-leg * 0.3, 0, -0.2]] });
  }
  // Its knees go, and it comes down upon its back.
  falls(part: number): Float32Array {
    const { m: { leg, deep }, hips } = this.to, down = Math.min(1, part / 0.5),
      over = Math.max(0, (part - 0.25) / 0.75) ** 1.4;
    const root = Rig.turned(hips, { lift: 1.5 * over },
      [-leg * 0.3 * down, 0, -leg * 0.4 * down * (1 - over) + (deep * 0.5 - hips[2]) * over]);
    const feet = this.to.legs.map(({ places: [, , , end] }, i): readonly [number, number, number] => {
      const [x, , z] = Rig.put(root, [hips[0] + (i ? 10 : 4) * over, end[1], i ? leg * 0.1 : 0]);
      return over ? [x - end[0], Math.max(z, 2), 1.3 * over] : [0, 0, 0];
    });
    return this.row({ root, lean: 0.25 * down * (1 - over), head: -0.2 * down + 0.1 * over, jaw: 0.15 * over, wag: 0.1,
      arms: [{ swing: 0.5 * down, out: 0.9 * over, bend: 0.5 }, { swing: 0.3 * down, out: 0.7 * over, bend: 0.3 }],
      feet });
  }
}
