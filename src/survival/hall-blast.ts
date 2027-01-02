import { Charms, type Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallCrowd } from './hall-crowd';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// How one goes: how far, in squares, and how far to either side, as an angle; how many seconds to the next; for how
// many it waits, and how near; how fast its front runs out, in squares a second; how far it throws them; and how much
// it chills.
interface Way { far: number; half: number; every: number; least: number; near: number; pace: number; back: number;
  chills: number }
interface Gone { id: number; from: Place; way: Place; since: number; force: number; met: Set<Body> }

// A cone in a slot that is one blast and not held: Cone of Cold, seldom and heavy, which leaves them frozen or nearly;
// and Gust of Wind, which harms nobody, and throws all before it far off, into webs, walls and one another.
export class HallBlast extends HallRested implements Stands {
  private static readonly ways: Readonly<Partial<Record<SpellId, Way>>> = {
    cone_of_cold: { far: 7, half: 0.56, every: 9, least: 4, near: 6.3, pace: 24, back: 0, chills: 2 },
    gust_of_wind: { far: 8, half: 0.42, every: 5.5, least: 3, near: 4, pace: 17, back: 8, chills: 0 },
  };
  private readonly aim: HallAim;
  private readonly way: Way;
  private many = 0;
  private out: Gone[] = [];
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
    this.way = HallBlast.ways[ability]!;
  }
  static is(id: SpellId): boolean { return id in this.ways; }
  private get far(): number { return this.way.far * this.cast.large; }
  on(tick: number): void {
    for (const one of this.out) { if (tick >= one.since) { this.runs(one, tick); } }
    this.out = this.out.filter(g => (tick - g.since) / HallClock.ticks * this.way.pace < this.far + 1);
    const way = !this.due(tick) ? undefined : this.best();
    if (!way) { return; }
    this.gone(tick, this.way.every);
    for (const from of this.around.casters()) {
      for (const turned of Charms.turns(this.cast, false)) { this.goes(from, way, { turned, tick }); }
    }
  }
  // Toward where most of them stand in it.
  private best(): Place | undefined {
    const { around: { player: { at } }, way: { least, near } } = this, all = this.aim.seen(near * this.cast.large);
    if (this.by) { return HallSpace.way(at, this.by.at); }
    let best: Place | undefined, most = least - 1;
    for (const foe of all) {
      const way = HallSpace.way(at, foe.at), many = HallAim.many(all.filter(f => this.in(f, at, way)));
      if (many > most) { [best, most] = [way, many]; }
    }
    return best;
  }
  private goes(from: Place, [x, y]: Place, { turned, tick }: { turned: number; tick: number }): void {
    const { around, ability, cast: { when, again, force }, far, way: { pace } } = this;
    const [c, s] = [Math.cos(turned), Math.sin(turned)], way: Place = [x * c - y * s, x * s + y * c];
    for (let n = 0; n <= again; n++) {
      const id = ++this.many, since = tick + Math.round((when + n * 0.6) * HallClock.ticks);
      this.out.push({ id, from, way, since, force: force / 2 ** n, met: new Set() });
      around.say({ kind: 'casts', id, ability, at: from, way, far, lasts: far / pace });
    }
  }
  private runs({ id, from, way, since, force, met }: Gone, tick: number): void {
    const { around, ability, way: { pace, chills } } = this, out = (tick - since) / HallClock.ticks * pace;
    for (const foe of around.foes()) {
      if (met.has(foe) || HallSpace.far(from, foe.at) - foe.round > out || !this.in(foe, from, way)) { continue; }
      met.add(foe);
      around.falls(ability, foe, { when: `${since}:${id}`, force, from });
      if (chills) { around.chills(foe, chills); }
      this.throws(foe, from);
    }
  }
  // One that comes back draws them in to whoever let it go.
  private throws(foe: Body, from: Place): void {
    const { around, cast: { path }, far, way: { back } } = this, off = HallSpace.far(from, foe.at),
      [x, y] = HallSpace.way(from, foe.at);
    if (path === 'returns') { HallCrowd.flings(foe, [-x, -y], Math.max(0, off - 1.4)); } else if (back) {
      around.throws(foe, [x, y], back * (1 - 0.5 * off / far));
    }
  }
  private in({ at, round }: Body, from: Place, [x, y]: Place): boolean {
    const off = HallSpace.far(from, at), aside = Math.atan2(round, off || 1);
    const on = ((at[0] - from[0]) * x + (at[1] - from[1]) * y) / (off || 1);
    return off - round <= this.far && Math.acos(Math.max(-1, Math.min(1, on))) <= this.way.half + aside
      && this.around.ground.clear(from, at);
  }
}
