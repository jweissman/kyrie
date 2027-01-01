import type { Joints, Leg } from './joints';
import { Space, type V } from './space';

// Where a cloth lies at one height: its middle, and how far it reaches to either side and before and behind; how far it
// is lifted, and how much higher it is to each step before them, where a foot behind has carried it up.
export interface Reach { ahead: number; right: number; deep: number; wide: number; up: number; rises: number }
// A ring of a skirt: how high it is at rest, and how far it hangs clear of the legs there, and as they go. late: how
// long ago the legs were where it still hangs, of the three moments a cloth is told of; knee: of a skirt that ends over
// the knee, and so goes with the thighs alone, however the feet are; lifts: how far a knee or a foot that is up lifts
// it there, past the half of it.
interface Ring { high: number; clear: number; goes: number; late: 0 | 1 | 2; knee?: true;
  lifts?: number }
interface Lift { on: number; up: number }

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
  private static leg({ top, knee, ankle, toe }: Leg, high: number, thigh: boolean): (readonly [V, number])[] {
    if (!thigh && high <= ankle[2] + 4) {
      // Its sole is behind it where the toe is down.
      return [[Space.plus(ankle, toe, 5), 4], [Space.plus(ankle, toe, -4), 3.5],
      [Space.plus(ankle, [toe[2] * 7, 0, 0]), 4]];
    }
    const [a, b, from, to] = thigh || high > knee[2] ? [top, knee, 8.4, 5.4] : [knee, ankle, 5.6, 3.6];
    const part = Math.max(0, Math.min(1, (a[2] - high) / Math.max(1, a[2] - b[2])));
    return [[Space.between(a, b, part), from + (to - from) * part]];
  }
  private static most(spots: readonly (readonly [V, number])[], k: 0 | 1, by: 1 | -1): number {
    return spots.reduce((far, [at, round]) => Math.max(far, at[k] * by + round), -99);
  }
  private static about({ legs, hips }: Joints, { high, knee, lifts = 1 }: Pick<Ring, 'high' | 'knee' | 'lifts'>,
    late = legs): Reach {
        const spots = [...legs, ...late].flatMap(l => this.leg(l, high, !!knee));
    // A shin thrown forward pushes a short skirt before it; one that is lifted behind comes out under it.
    const before = knee ? [...spots, ...[...legs, ...late].flatMap(l => this.leg(l, high, false))] : spots;
    const [front, back] = [this.most(before, 0, 1), this.most(spots, 0, -1)];
    const [right, left] = [this.most(spots, 1, 1), this.most(spots, 1, -1)];
            // A foot off the floor carries the cloth over it up, or a knee does.
    const [one, two] = late.map(leg => knee ? leg.knee : leg.ankle)
      .map(at => ({ on: at[0], up: Math.max(0, at[2] - high) * lifts })) as [Lift, Lift];
    const apart = two.on - one.on, rises = (two.up - one.up) * apart / (apart ** 2 + 200) * 0.9;
    // No narrower than the hips above it leave it.
    const part = Math.min(1, high / 53);
    return { ahead: (front - back) / 2, right: (right - left) / 2, deep: Math.max(8.5 * part + 4, (front + back) / 2),
      wide: Math.max(12 * part + 4, (right + left) / 2), rises,
      up: (one.up + two.up) * 0.4 + Math.max(0, hips[2] - 53) * 0.3 };
  }
  // moments: how they hold themselves now, a little before, and a little before that, by which their clothes still
  // hang. All are told of somebody facing east.
  static of(moments: readonly [Joints, Joints, Joints], rest: Joints): Float32Array {
    const out = new Float32Array(this.many * 12), [now, before] = moments, { wind, pose: { feet } } = before;
    // A cloak sways as the feet go by turns.
    const sway = (feet[0].ahead - feet[1].ahead) * 0.08;
    for (const [n, ring] of this.skirt.entries()) {
      const a = this.about(rest, ring), b = this.about(now, ring, moments[ring.late].legs);
      const still = ring.clear, ease = wind ? ring.goes : still;
      const [deep, wide] = [(b.deep + ease) / (a.deep + still), (b.wide + ease) / (a.wide + still)];
      const back = Math.max(0, 44 - ring.high) / 19 * wind * -1.5;
      out.set([deep, 0, 0, b.ahead + back - a.ahead * deep, 0, wide, 0, b.right - a.right * wide, b.rises * deep, 0, 1,
        b.up - b.rises * a.ahead * deep], n * 12);
    }
    for (const [n, high] of this.cloak.entries()) {
      const a = this.about(rest, { high }), b = this.about(now, { high }, before.legs), far = n + 0.35;
      const back = (b.ahead - b.deep) - (a.ahead - a.deep), blown = Math.min(0, back) * 0.8 - wind * 13 * far;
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
