import type { Joints, Leg } from './joints';
import { Space, type V } from './space';

// Where a cloth lies at one height: its middle, and how far it reaches to either side and before and behind; how far it
// is lifted, and how much higher it is to each step before them, where a foot behind has carried it up.
interface Reach { ahead: number; right: number; deep: number; wide: number; up: number; rises: number }

interface Ring { high: number; knee?: boolean }
interface Lift { on: number; up: number }

// How cloth hangs on a body, as bones of its own, so that the card moves it with the rest: a skirt lies about both legs
// wherever they are, at three heights; and a cloak hangs clear of whatever is behind them, and is blown back as they go.
export class Cloths {
  // A skirt's rings at rest, a bone to each: three of one to the floor, and that which one to the knee ends in. Then the
  // heights of a cloak's two.
  static readonly skirt: readonly Ring[] = [{ high: 44, knee: true }, { high: 28 }, { high: 6 },
    { high: 29, knee: true }];
  static readonly cloak = [44, 8] as const;
  static readonly many = Cloths.skirt.length + Cloths.cloak.length;
  // Where a leg is at a height, and how thick: and below the ankle, from heel to toe.
  private static leg({ top, knee, ankle, toe }: Leg, high: number, thigh: boolean): (readonly [V, number])[] {
    if (!thigh && high <= ankle[2] + 2) { return [[Space.plus(ankle, toe, 11), 3], [Space.plus(ankle, toe, -4), 3]]; }
    const [a, b, from, to] = thigh || high > knee[2] ? [top, knee, 8.4, 5.4] : [knee, ankle, 5.6, 3.6];
    const part = Math.max(0, Math.min(1, (a[2] - high) / Math.max(1, a[2] - b[2])));
    return [[Space.between(a, b, part), from + (to - from) * part]];
  }
  // knee: of a skirt that ends there, and so goes with the thighs alone, however the feet are.
  private static about({ legs, hips }: Joints, { high, knee = false }: Ring, late = legs): Reach {
    const spots = [...legs, ...late].flatMap(l => this.leg(l, high, knee)), most = (k: 0 | 1, by: 1 | -1): number =>
      spots.reduce((far, [at, round]) => Math.max(far, at[k] * by + round), -99);
    const [front, back, right, left] = [most(0, 1), most(0, -1), most(1, 1), most(1, -1)];
    // A foot off the floor carries the cloth over it up, or a knee does.
    const [one, two] = legs.map(leg => knee ? leg.knee : leg.ankle)
      .map(at => ({ on: at[0], up: Math.max(0, at[2] - high) })) as [Lift, Lift];
    const apart = two.on - one.on, rises = (two.up - one.up) * apart / (apart ** 2 + 200) * 0.9;
    // No narrower than the hips above it leave it.
    const part = Math.min(1, high / 53);
    return { ahead: (front - back) / 2, right: (right - left) / 2, deep: Math.max(8.5 * part + 4, (front + back) / 2),
      wide: Math.max(12 * part + 4, (right + left) / 2), rises,
      up: (one.up + two.up) * 0.4 + Math.max(0, hips[2] - 53) * 0.3 };
  }
  // late: how they held themselves a moment before, which is where their clothes still hang: about the legs as they are,
  // and as they were. All are told of somebody facing east.
  static of(now: Joints, late: Joints, rest: Joints): Float32Array {
    const out = new Float32Array(this.many * 12), { wind, pose: { feet } } = late;
    // A cloak sways as the feet go by turns.
    const sway = (feet[0].ahead - feet[1].ahead) * 0.08;
    for (const [n, ring] of this.skirt.entries()) {
      const a = this.about(rest, ring), b = this.about(now, ring, late.legs),
        [deep, wide] = [b.deep / a.deep, b.wide / a.wide];
      const back = (44 - ring.high) / 19 * wind * -1.5;
      out.set([deep, 0, 0, b.ahead + back - a.ahead * deep, 0, wide, 0, b.right - a.right * wide, b.rises * deep, 0, 1,
        b.up - b.rises * a.ahead * deep], n * 12);
    }
    for (const [n, high] of this.cloak.entries()) {
      const a = this.about(rest, { high }), b = this.about(now, { high }, late.legs), far = n + 0.35;
      const back = (b.ahead - b.deep) - (a.ahead - a.deep), blown = Math.min(0, back) * 0.8 - wind * 20 * far;
      out.set([1, 0, 0, blown, 0, 1, 0, sway * far, 0, 0, 1, wind * 9 * far], (n + this.skirt.length) * 12);
    }
    return out;
  }
  // The middle of a skirt's ring at rest, and how far it reaches.
  static ring(rest: Joints, n: number): Reach { return this.about(rest, this.skirt[n]!); }
}
