import type { Joints, Leg } from './joints';
import { Space, type V } from './space';

// Where a cloth lies at one height: its middle, and how far it reaches to either side and before and behind; how far it
// is lifted, and how much higher it is to each step before them, where a foot behind has carried it up; and how much
// further before them it is to each step to the right, drawn by the leg that is.
export interface Reach { ahead: number; right: number; deep: number; wide: number; up: number; rises: number;
  drawn: number }
// A ring of a skirt: how high it is at rest, and how far it hangs clear of the legs there, and as they go. late: how
// long ago the legs were where it still hangs, of the three moments a cloth is told of; knee: of a skirt that ends over
// the knee, and so goes with the thighs alone, however the feet are; lifts: how far a knee or a foot that is up lifts
// it there, past the half of it.
interface Ring { high: number; clear: number; goes: number; late: 0 | 1 | 2; knee?: true;
  lifts?: number }
// What is asked of a cloth: at what height, and whether it is a cloak, which goes over the rest and is not drawn.
interface Asked extends Pick<Ring, 'high' | 'knee' | 'lifts'> { over?: true }
interface Lift { on: number; up: number }
type Drape = readonly [front: number, back: number, lift: number, slope: number];
// A place on a leg, and how thick it is there.
type Spot = readonly [V, number];

// How cloth hangs on a body, as bones of its own, so that the card moves it with the rest: a skirt lies about both legs
// wherever they are and were, each of its rings with a weight of its own; and a cloak hangs clear of whatever is behind
// them, and is blown back as they go.
export class Cloths {
  // A bone to each: three of a robe, the lower the later; that a tunic ends in, close to the thighs; and that which a
  // coat of mail ends in, over it. Then the heights of a cloak's two.
  static readonly skirt: readonly Ring[] = [{ high: 44, clear: 4.4, goes: 3.4, late: 0, knee: true, lifts: 1.4 },
    { high: 28, clear: 5, goes: 3.4, late: 1 }, { high: 6, clear: 6.5, goes: 5, late: 2 },
    { high: 32, clear: 4.2, goes: 3.6, late: 0, knee: true, lifts: 0.4 },
      { high: 41, clear: 6.2, goes: 6, late: 0, knee: true, lifts: 0.5 }];
  static readonly cloak = [44, 8] as const;
  static readonly many = Cloths.skirt.length + Cloths.cloak.length;
  // Where a leg is at a height, and how thick; below the ankle, its heel. The toes may come out under a hem.
  private static leg({ top, knee, ankle, toe }: Leg, high: number, thigh: boolean): Spot[] {
    if (!thigh && high <= ankle[2] + 4) {
      // Its sole is behind it where the toe is down.
      return [[Space.plus(ankle, toe, 5), 4], [Space.plus(ankle, toe, -4), 3.5],
      [Space.plus(ankle, [toe[2] * 7, 0, 0]), 4]];
    }
    const [a, b, from, to] = thigh || high > knee[2] ? [top, knee, 8.4, 5.4] : [knee, ankle, 5.6, 3.6];
    const part = Math.max(0, Math.min(1, (a[2] - high) / Math.max(1, a[2] - b[2])));
    return [[Space.between(a, b, part), from + (to - from) * part]];
  }
  // A knee that is as high as the cloth, or higher, pushes it before them.
  private static bent(leg: Leg, high: number): Spot {
    const [[at, round]] = this.leg(leg, high, false) as [Spot], { knee } = leg;
    return [Space.between(at, knee, Math.max(0, Math.min(1, (knee[2] - high + 8) / 8))), Math.max(round, 5.6)];
  }
  private static most(spots: readonly Spot[], k: 0 | 1, by: 1 | -1): number {
    return spots.reduce((far, [at, round]) => Math.max(far, at[k] * by + round), -99);
  }
  private static about({ legs, hips }: Joints, { high, knee, lifts = 1, over }: Asked,
    late = legs): Reach {
    const drawn = knee || over ? 0 : this.drawn(late, high);
    const all = [...legs, ...late], spots = this.along(drawn, all.flatMap(l => this.leg(l, high, !!knee)));
    // A shin thrown forward pushes a short skirt before it; one that is lifted behind comes out under it.
    const before = [...spots, ...this.along(drawn, all.map(l => this.bent(l, high))),
      ...knee ? all.flatMap(l => this.leg(l, high, false)) : []];
    // A flexed knee lifts a fold in front of the thigh. Keep that allowance through the next lower
    // ring too, so the straight panels between the two clear the kneecap.
    const lift = over ? 0 : Math.max(0, legs[0].knee[2] - 30, legs[1].knee[2] - 30);
    const fold = Math.min(6.6, lift * 0.64) * Math.min(1, high / 38);
    const spread = fold * (high < 32 ? 0.56 : 0.24);
    const [front, back] = [this.most(before, 0, 1) + fold, this.most(spots, 0, -1)];
    const [right, left] = [this.most(spots, 1, 1), this.most(spots, 1, -1)];
            // A foot off the floor carries the cloth over it up, or a knee does.
    const [one, two] = late.map(leg => knee ? leg.knee : leg.ankle)
      .map(at => ({ on: at[0], up: Math.max(0, at[2] - high) * lifts })) as [Lift, Lift];
    const apart = two.on - one.on, most = 0.42;
    // But it is heavy, and is not thrown up behind them like a flag.
    const rises = Math.max(-most, Math.min(most, (two.up - one.up) * apart / (apart ** 2 + 200) * 0.9));
    // No narrower than the hips above it leave it.
    const part = Math.min(1, high / 53);
    return { ahead: (front - back) / 2, right: (right - left) / 2, deep: Math.max(8.5 * part + 4, (front + back) / 2),
      wide: Math.max(12 * part + 4, (right + left) / 2 + spread), rises, drawn,
      up: (one.up + two.up) * 0.4 + Math.max(0, hips[2] - 53) * 0.3 };
  }
  // Places told along a cloth that is so much drawn.
  private static along(drawn: number, some: readonly Spot[]): Spot[] {
    return some.map(([[x, y, z], round]) => [[x - y * drawn, y, z], round]);
  }
  // How a long skirt is drawn by the leg before, and left by the one behind.
  private static drawn(legs: Joints['legs'], high: number): number {
    const [left, right] = legs.map(l => this.leg(l, high, false)[0]![0]) as [V, V];
    return Math.max(-0.55, Math.min(0.55, (right[0] - left[0]) / 17 * 0.3));
  }
  private static readonly cloaks: readonly Asked[] = this.cloak.map(high => ({ high, over: true }));
  // How each cloth lies at rest, which is the same in every frame.
  private static readonly rests = new WeakMap<Joints, Map<Asked, Reach>>();
  private static rested(rest: Joints, asked: Asked): Reach {
    const all = this.rests.get(rest) ?? new Map<Asked, Reach>(), had = all.get(asked) ?? this.about(rest, asked);
    all.set(asked, had);
    this.rests.set(rest, all);
    return had;
  }
  // A running hem clears the trailing boot by lifting over it. If the cloth
  // follows the full spread of both feet it stretches into a horizontal shelf.
  // Each row gives the front, back, lift and slope of one ring at speed.
  private static stride(legs: Joints['legs'], speed: number): Drape[] {
    const [a, b] = legs, near = Math.max(a.knee[0], b.knee[0]), far = Math.min(a.knee[0], b.knee[0]);
    const lead = Math.max(a.ankle[0], b.ankle[0]), tail = Math.min(a.ankle[0], b.ankle[0]);
    return [
      [near * 0.8 + 4.8, Math.min(-10, far * 0.58 - 6), 0.9, 0.034],
      [Math.max(near, lead) + 8.6, Math.min(-15, far * 0.84 - 8 - 13 * (1 - speed)), 1.2, 0.01],
      [Math.max(lead, near * 0.8) + 9, Math.min(-18, tail * 0.52 - 7 - 17 * (1 - speed)), 8.9, -0.156],
      [near + 3.5, Math.min(-11, far - 4.5), 3.6, -0.07],
      [near * 0.81 + 4.5, Math.min(-10, far * 0.75 - 5), 0.2, -0.015],
    ];
  }
  private static mix(speed: number, x: number, y: number): number { return x + (y - x) * speed; }
  private static moving(reach: Reach, targets: Drape, speed: number, draw?: number): Reach {
    const [front, back, lift, rises] = targets;
    return { ...reach, ahead: this.mix(speed, reach.ahead, (front + back) / 2),
      deep: this.mix(speed, reach.deep, (front - back) / 2),
      drawn: draw ?? reach.drawn * 0.82, rises: this.mix(speed, reach.rises, rises),
      up: this.mix(speed, reach.up, lift),
      wide: reach.wide + speed * 2 };
  }
  // moments: how they hold themselves now, a little before, and a little before that, by which their clothes still
  // hang. All are told of somebody facing east.
  static of(moments: readonly [Joints, Joints, Joints], rest: Joints): Float32Array {
    const out = new Float32Array(this.many * 12), [now, before] = moments, { wind, pose: { feet } } = before;
    // A cloak sways as the feet go by turns.
    const sway = (feet[0].ahead - feet[1].ahead) * 0.08;
    const speed = Math.min(1, wind), stride = speed ? this.stride(now.legs, speed) : undefined;
    const draw = (now.legs[1].knee[0] - now.legs[0].knee[0]) * 0.012 * speed;
    for (const [n, ring] of this.skirt.entries()) {
      // Of somebody who sits, it lies as much lower as their hips do.
      const low = Math.max(0, rest.hips[2] - now.hips[2] - 10) * ring.high / 44;
      const a = this.rested(rest, ring),
        base = this.about(now, { ...ring, high: ring.high - low }, moments[ring.late].legs);
      const b = stride ? this.moving(base, stride[n]!, speed, ring.knee ? draw : undefined) : base;
      const still = ring.clear, ease = wind ? ring.goes : still;
      const [deep, wide] = [(b.deep + ease) / (a.deep + still), (b.wide + ease) / (a.wide + still)];
      const back = Math.max(0, 44 - ring.high) / 19 * wind * -1.5;
      const side = b.right - a.right * wide, { drawn, rises } = b;
      // A long skirt is caught up as they run, and their feet are seen under it.
      const up = b.up + (ring.knee ? 0 : Math.max(0, wind - 0.25) * (44 - ring.high) * 0.32);
      out.set([deep, drawn * wide, 0, b.ahead + back - a.ahead * deep + drawn * side, 0, wide, 0, side, rises * deep,
        0, 1, up - low - rises * a.ahead * deep], n * 12);
    }
    for (const [n, own] of this.cloaks.entries()) {
      const a = this.rested(rest, own), b = this.about(now, own, before.legs),
        far = n + 0.35;
      const back = (b.ahead - b.deep) - (a.ahead - a.deep), blown = Math.min(0, back) * 0.8 - wind * 16 * far;
      out.set([1, 0, 0, blown, 0, 1, 0, sway * far, 0, 0, 1, wind * 6 * far], (n + this.skirt.length) * 12);
    }
    return out;
  }
  // The middle of a skirt's ring at rest, and how far it reaches.
  static ring(rest: Joints, n: number): Reach {
    const ring = this.skirt[n]!, own = this.about(rest, ring);
    return { ...own, deep: own.deep + ring.clear, wide: own.wide + ring.clear };
  }
  static between(a: Reach, b: Reach, part: number): Reach {
    return Object.fromEntries(Object.entries(a).map(([k, n]: [string, number]) =>
      [k, n + (b[k as keyof Reach] - n) * part])) as unknown as Reach;
  }
}
