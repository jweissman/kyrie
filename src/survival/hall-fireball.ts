import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// One that is on its way: its number, where it bursts, and at which tick.
interface Thrown { id: number; to: Place; at: number }

// Fireball in a slot: fire is gathered in the hand while there is a crowd in sight, thrown into the thickest of it, and
// bursts there on all who are near. It goes off nowhere that it would reach whoever plays, and so wants them at a
// distance, and together.
export class HallFireball implements Stands {
  readonly ability = 'fireball';
  // The books' twenty feet about its middle, in squares; from how far off it is thrown; for how many it waits; how many
  // seconds from one to the next, and to gather it; how many squares it flies in one; and how far past
  // its edge it throws whoever is in it, and how much less of the whole way some of them go.
  static readonly far = 4;
  private static readonly reach = 11;
  // How much further off it is thrown than it would reach whoever plays.
  private static readonly clear = 0.8;
  private static readonly least = 3;
  private static readonly every = 9;
  static readonly gathers = 0.62;
  static readonly pace = 21;
  private static readonly back = { past: 1.5, less: 0.7 } as const;
  // Where it burst last, which is where it strikes from.
  from?: Place;
  private ready = 0;
  private many = 0;
  // From which tick it lies in the hand, gathered; and the one that flies.
  private held?: number;
  private flies?: Thrown;
  constructor(private readonly around: Around, private readonly fire: (at: Place, far: number) => void) {}
  on(tick: number): void {
    const { around } = this, { gathers, least } = HallFireball;
    if (this.flies && tick >= this.flies.at) { this.bursts(this.flies, tick); }
    if (this.flies || tick < this.ready) { return; }
    if (this.held === undefined) {
      if (around.foes().filter(this.seen.bind(this)).length < least) { return; }
      this.held = tick + Math.round(gathers * HallClock.ticks);
      around.say({ kind: 'gathers', ability: this.ability, lasts: gathers });
    }
    if (tick >= this.held) { this.throws(tick); }
  }
  private seen({ at }: Body): boolean {
    const { around: { player: { at: [x, y] }, ground, sees } } = this, [wide, tall] = sees();
    return Math.abs(at[0] - x) <= wide && Math.abs(at[1] - y) <= tall && HallSpace.far([x, y], at) <= HallFireball.reach
      && ground.clear([x, y], at);
  }
  // At whomever most others will be near by the time that it comes. While there is no such place it stays in the hand.
  private throws(tick: number): void {
    const { around: { player: { at, round } } } = this, { far, least, every, gathers, clear } = HallFireball;
    const all = this.around.foes().filter(this.seen.bind(this)).map(f => this.soon(f));
    let best: Place | undefined, most = least - 1;
    for (const to of all) {
      if (HallSpace.far(at, to) < far + round + clear) { continue; }
      const many = all.filter(o => HallSpace.far(o, to) <= far).length;
      if (many > most) { [best, most] = [to, many]; }
    }
    if (!best) { return; }
    const ticks = Math.max(1, Math.round(HallSpace.far(at, best) / HallFireball.pace * HallClock.ticks));
    this.flies = { id: ++this.many, to: best, at: tick + ticks };
    [this.held, this.ready] = [undefined, tick + Math.round((every - gathers) * HallClock.ticks)];
    this.around.say({ kind: 'hurls', ball: this.many, at, to: best, far, lasts: ticks / HallClock.ticks });
  }
  // Where one will be once it has flown there, if they come on as they do.
  private soon({ at: [x, y], pace, slow = 1 }: Body): Place {
    const [a, b] = this.around.player.at, off = HallSpace.far([x, y], [a, b]) || 1;
    const on = Math.min(off, pace * slow * off / HallFireball.pace) / off;
    return this.around.ground.stood([x + (a - x) * on, y + (b - y) * on], 0.3);
  }
  private bursts({ id, to }: Thrown, tick: number): void {
    const { around } = this, { far, back } = HallFireball;
    this.flies = undefined;
    this.from = to;
    around.say({ kind: 'bursts', ball: id, at: to, far });
    for (const foe of around.foes()) {
      const off = HallSpace.far(foe.at, to);
      if (off - foe.round > far || !around.ground.clear(to, foe.at)) { continue; }
      // Out past the edge of it, from wherever they were, each a little nearer or further.
      const own = back.less + (1 - back.less) * (HallNames.number(foe.fighter.id) * 0.618 % 1);
      around.falls(this.ability, foe, String(tick), (Math.max(0, far - off) + back.past) * own);
    }
    this.fire(to, far);
  }
}
