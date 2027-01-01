import { Charms, type Cast, type Step } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// One that is on its way: its number, where it bursts, how far about, and at which tick; with what force, and what it
// does then (Charms.next).
interface Thrown { id: number; to: Place; far: number; at: number; force: number; on: readonly Step[] }
type Sent = Pick<Thrown, 'to' | 'far' | 'force' | 'on'>;

// A ball in a slot, as Fireball is: fire is gathered in the hand while there is a crowd in sight, thrown into the
// thickest of it, and bursts there on all who are near. It goes off nowhere that it would reach whoever plays, and so
// wants them at a distance, and together.
export class HallFireball extends HallRested implements Stands {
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
  // How large each is of two that are thrown at once; and one that goes on from where another burst.
  private static readonly lesser = 0.72;
  // One that goes off again: after how many ticks, upon how many at the most, and how far about.
  private static readonly flare = { least: 5, most: 6, far: 1.9 } as const;
  // Who was burning as the last one burst.
  private lit = new Set<string>();
  private many = 0;
  // From which tick it lies in the hand, gathered; and those that fly.
  private held?: number;
  private flies: Thrown[] = [];
  constructor(readonly ability: string, private readonly around: Around, readonly cast: Cast) { super(); }
  on(tick: number): void {
    const { around } = this, { gathers } = HallFireball;
    for (const ball of this.flies.filter(b => tick >= b.at)) { this.bursts(ball, tick); }
    if (this.flies.length || tick < this.ready) { return; }
    if (this.held === undefined) {
      if (around.foes().filter(this.seen.bind(this)).length < this.least(HallFireball.least)) { return; }
      this.held = tick + Math.round((gathers + this.cast.when) * HallClock.ticks);
      around.say({ kind: 'gathers', ability: this.ability, lasts: gathers });
    }
    if (tick >= this.held) { this.throws(tick); }
  }
  private seen({ at }: Body): boolean {
    const { around: { player: { at: [x, y] }, ground, sees } } = this, [wide, tall] = sees();
    return Math.abs(at[0] - x) <= wide && Math.abs(at[1] - y) <= tall && HallSpace.far([x, y], at) <= HallFireball.reach
      && ground.clear([x, y], at);
  }
  private get far(): number {
    return HallFireball.far * this.cast.large * (this.cast.many > 1 ? HallFireball.lesser : 1);
  }
  // At whomever most others will be near by the time that it comes, and each of several at others. While there is no
  // such place it stays in the hand.
  private throws(tick: number): void {
    const { around: { casters }, far, cast: { many, on, force } } = this, { every, gathers } = HallFireball;
    const all = this.around.foes().filter(this.seen.bind(this)).map(f => this.soon(f));
    const first = this.thickest(all, HallFireball.least, []) ?? (this.few ? this.short() : undefined);
    if (!first) { return; }
    [this.held, this.ready] = [undefined, tick + Math.round((every * this.pace - gathers) * HallClock.ticks)];
    for (const from of casters()) {
      const to: Place[] = [first];
      for (let n = 1; n < many; n++) { to.push(this.thickest(all, 1, to) ?? this.beside(first, n)); }
      for (const one of to) { this.hurls(from, { to: one, far, force, on }, tick); }
    }
  }
  private thickest(all: readonly Place[], least: number, had: readonly Place[]): Place | undefined {
    const { around: { player: { at, round } }, far } = this, off = far + round + HallFireball.clear;
    let best: Place | undefined, most = least - 1;
    for (const to of all) {
      if (HallSpace.far(at, to) < off || had.some(h => HallSpace.far(h, to) < far * 1.2)) { continue; }
      const many = all.filter(o => HallSpace.far(o, to) <= far).length;
      if (many > most) { [best, most] = [to, many]; }
    }
    return best;
  }
  // As near as it can burst and not reach whoever throws it, toward where that is on the most of them, for one who waits
  // for no crowd.
  private short(): Place | undefined {
    const { around: { foes, player: { at, round }, ground }, far } = this, off = far + round + 0.1;
    const all = foes().filter(this.seen.bind(this)).map(f => f.at);
    let best: Place | undefined, most = 0;
    for (const foe of all) {
      const [x, y] = HallSpace.way(at, foe), to = ground.stood([at[0] + x * off, at[1] + y * off], 0.3);
      const many = ground.clear(at, to) ? all.filter(o => HallSpace.far(o, to) <= far).length : 0;
      if (many > most) { [best, most] = [to, many]; }
    }
    return best;
  }
  // To one side of a place and then to the other, as it is seen from whoever plays.
  private beside(to: Place, n: number): Place {
    const { around: { player: { at }, ground }, far } = this, [x, y] = HallSpace.way(at, to);
    const by = far * 1.3 * Math.ceil(n / 2) * (n % 2 ? 1 : -1);
    return ground.stood([to[0] - y * by, to[1] + x * by], 0.3);
  }
  private hurls(from: Place, one: Sent, tick: number): void {
    const ticks = Math.max(1, Math.round(HallSpace.far(from, one.to) / HallFireball.pace * HallClock.ticks));
    const id = ++this.many, { again } = this.cast;
    this.flies.push({ ...one, id, at: tick + ticks });
    this.around.say({ kind: 'hurls', ball: id, at: from, to: one.to, far: one.far, lasts: ticks / HallClock.ticks });
    for (let n = 1; n <= again; n++) {
      this.flies.push({ ...one, id, at: tick + ticks + n * HallClock.ticks, force: one.force / 2 ** n, on: [] });
    }
  }
  // Where one will be once it has flown there, if they come on as they do.
  private soon({ at: [x, y], pace, slow = 1 }: Body): Place {
    const [a, b] = this.around.player.at, off = HallSpace.far([x, y], [a, b]) || 1;
    const on = Math.min(off, pace * slow * off / HallFireball.pace) / off;
    return this.around.ground.stood([x + (a - x) * on, y + (b - y) * on], 0.3);
  }
  private bursts(ball: Thrown, tick: number): void {
    const { around, cast: { path } } = this, { id, to, far, force } = ball, back = HallFireball.back;
    this.flies = this.flies.filter(b => b !== ball);
    this.lit = new Set(around.foes().filter(f => around.alight(f)).map(f => f.fighter.id));
    around.say({ kind: 'bursts', ball: id, at: to, far });
    for (const foe of around.foes()) {
      const off = HallSpace.far(foe.at, to);
      if (off - foe.round > far || !around.ground.clear(to, foe.at)) { continue; }
      const how = { when: `${id}:${tick}`, force };
      // One that comes back draws them in to the middle of it.
      if (path === 'returns') {
        const [x, y] = foe.at;
        around.falls(this.ability, foe, { ...how, from: [2 * x - to[0], 2 * y - to[1]], back: Math.max(0, off - 0.5),
          heaps: true });
        continue;
      }
      // Out past the edge of it, from wherever they were, each a little nearer or further.
      const own = back.less + (1 - back.less) * (HallNames.number(foe.fighter.id) * 0.618 % 1);
      around.falls(this.ability, foe, { ...how, from: to, back: (Math.max(0, far - off) + back.past) * own });
    }
    around.fire(to, far, this.ability);
    this.goesOn(ball, tick);
  }
  // Where it is to spring on it goes off again upon each who was burning already; and where nobody was, it is thrown
  // on, at the next of them.
  private flares({ id, to, far }: Thrown, tick: number, next: NonNullable<ReturnType<typeof Charms.next>>): boolean {
    const { least, most, far: wide } = HallFireball.flare;
    const all = this.around.foes().filter(f => this.lit.has(f.fighter.id) && HallSpace.far(f.at, to) < far * 1.5);
    for (const [n, { at }] of all.slice(0, most).entries()) {
      this.flies.push({ id: id * 100 + n, to: at, far: wide, at: tick + least + n * 2, force: next.force, on: [] });
    }
    return all.length > 0;
  }
  private goesOn(ball: Thrown, tick: number): void {
    const { to, far, on, force } = ball, next = Charms.next(on, force), had: Place[] = [to];
    if (next?.does === 'springs' && this.flares(ball, tick, next)) { return; }
    for (let n = 0; n < (next?.many ?? 0); n++) {
      const all = this.around.foes().filter(f => HallSpace.far(f.at, to) < far * 2.5).map(f => f.at);
      const one = this.thickest(all, 1, had);
      if (!one) { return; }
      had.push(one);
      this.hurls(to, { to: one, far: far * HallFireball.lesser, force: next!.force, on: next!.on }, tick);
    }
  }
}
