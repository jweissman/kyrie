import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Armed } from './hall-standing';
import type { Place } from './hall-types';

// What a stroke has of how whoever strikes it has stood or gone: how many times as often it comes; and how much further
// it reaches and throws back, in squares; and how much of the speed that comes with a level there is in it, to 1.
export interface Given { quick: number; reach: number; back: number; whole: number }

// How one who fights with arms stands or goes (DR-737, OR-14369). Planted: the longer their feet have been still the
// more often they strike and the further, and the less a blow tells on them; and at the first step all of that is gone.
// Headlong: the further they have run without a stop or a turn about, the heavier the next stroke, until it is a
// charge; and whoever stops, or is turned in a corner, has a sword like any other.
export class HallStance {
  // How long one stands before one is planted, and is so as deep as one can be, in seconds; and how far is standing
  // still yet, in a tick.
  private static readonly stands = { from: 0.35, whole: 1.8, still: 0.03 } as const;
  // What there is of it at once, and what comes with its depth.
  private static readonly planted = { quick: [0.6, 0.9], reach: [0.5, 0.6], back: [0.5, 0.9],
    harm: [1 / 3, 1 / 4] } as const;
  // From how many squares run there is anything behind a stroke, and at how many all of it. How long ago it is that
  // they are held to be going still the same way as, in seconds; and how much is left of it, each tick that they are
  // not.
  private static readonly runs = { from: 3, whole: 7.5, over: 0.25, turned: 0.8 } as const;
  private static readonly headlong = { reach: 0.4, back: 1.9 } as const;
  // Whoever has learned the one or the other, and does not do it, strikes the more seldom the higher they have come:
  // from which level, how much for each, and down to what; and how much oftener a charge comes.
  private static readonly plain = { from: 3, each: 0.08, least: 0.5, hard: 0.6 } as const;
  // How much of the time goes by for the sweep and the parry of one who does not do as they have learned to; and for
  // how many seconds after a throw they have who throws.
  private static readonly idle = { part: 0.15, thrown: 1.6 } as const;
  // How far one has gone who runs, and has no hand for anybody.
  private static readonly going = 1.2;
  // From how much of it a stroke is a charge.
  static readonly charge = 0.5;
  // Whom one runs against goes so many squares aside, at the second of the two; and how near that is.
  private static readonly aside = { squares: 2.2, near: 0.2 } as const;
  private readonly was: Place[] = [];
  private stood = 0;
  private gone = 0;
  private told = false;
  private charged = false;
  has: Readonly<Record<'planted' | 'headlong' | 'seize', number>> = { planted: 0, headlong: 0, seize: 0 };
  // By this the sweep and the parry come again, in ticks of a clock that hardly goes but while they stand, run or throw
  // as they have learned to.
  time = 0;
  private threw = -Infinity;
  constructor(private readonly around: Armed) {}
  get planted(): boolean {
    return !!this.has.planted && this.stood >= HallStance.stands.from * HallClock.ticks;
  }
  // How deep, from 0 to 1.
  private get deep(): number {
    const { from, whole } = HallStance.stands;
    return Math.max(0, Math.min(1, (this.stood / HallClock.ticks - from) / (whole - from)));
  }
  // How much of a whole charge they have run.
  get hard(): number {
    const { from, whole } = HallStance.runs;
    return this.has.headlong ? Math.max(0, Math.min(1, (this.gone - from) / (whole - from))) : 0;
  }
  get runs(): boolean { return this.gone > HallStance.going; }
  // How much of a blow tells on them: a third, and a fourth once they are as deep as they can be.
  get harm(): number {
    const [all, least] = HallStance.planted.harm;
    return !this.planted ? 1 : this.deep < 1 ? all : least;
  }
  given(): Given {
    const { planted: { quick, reach, back }, headlong, plain } = HallStance, { hard, deep, has } = this;
    if (this.planted) {
      return { quick: 1 + quick[0] + quick[1] * deep, reach: reach[0] + reach[1] * deep, back: back[0] + back[1] * deep,
        whole: 1 };
    }
    if (!has.planted && !has.headlong) { return { quick: 1, reach: 0, back: 0, whole: 0.3 }; }
    const slow = Math.max(plain.least, 1 - plain.each * Math.max(0, this.around.level() - plain.from));
    return { quick: slow + (1 + plain.hard - slow) * hard, reach: headlong.reach * hard,
      back: headlong.back * hard, whole: hard };
  }
  // How far they have run, less whatever they have lost by going back upon their own way.
  private ran(at: Place, last: Place): void {
    const { was } = this, { over, turned, whole } = HallStance.runs,
      n = was.length - Math.round(over * HallClock.ticks);
    const [[a, b], [c, d]] = [was[Math.max(0, n)]!, was[Math.max(0, n) + 1] ?? last];
    const same = (at[0] - last[0]) * (c - a) + (at[1] - last[1]) * (d - b);
    this.gone = this.stood ? 0 : Math.min(whole, same < 0 ? this.gone * turned : this.gone + HallSpace.far(last, at));
  }
  // They have thrown somebody.
  throws(): void { this.threw = this.time; }
  private get does(): boolean {
    const { has: { planted, headlong, seize }, runs } = this;
    return planted ? this.planted : headlong ? runs
      : !seize || this.time < this.threw + HallStance.idle.thrown * HallClock.ticks;
  }
  on(): void {
    const { player: { at }, say } = this.around, last = this.was.at(-1);
    this.time += this.does ? 1 : HallStance.idle.part;
    this.stood = last && HallSpace.far(last, at) < HallStance.stands.still ? this.stood + 1 : 0;
    if (last) { this.ran(at, last); }
    this.was.push([at[0], at[1]]);
    if (this.was.length > HallClock.ticks) { this.was.shift(); }
    if (this.planted !== this.told) { say({ kind: 'braces', set: this.told = this.planted }); }
    // Once it is there it is not gone for a step to the side.
    const { hard, charged } = this, set = hard >= (charged ? 0.35 : HallStance.charge);
    if (set !== charged) { say({ kind: 'charges', set: this.charged = set }); }
    if (this.has.headlong > 1 && this.hard >= 1) { this.shoulders(); }
  }
  // All who are in the way are put aside, each to the side that it is on.
  private shoulders(): void {
    const { player: { at, round }, foes, flies, way, heaves } = this.around, { near, squares } = HallStance.aside;
    const [x, y] = way();
    for (const foe of foes()) {
      const far = HallSpace.far(at, foe.at) - round - foe.round;
      if (far > near || flies(foe)) { continue; }
      const [dx, dy] = HallSpace.way(at, foe.at), to: Place = [dx + x * 0.6, dy + y * 0.6];
      const long = Math.hypot(...to) || 1;
      heaves(foe, [to[0] / long, to[1] / long], { squares });
    }
  }
}
