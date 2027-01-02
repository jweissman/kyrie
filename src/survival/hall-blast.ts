import { Charms, type Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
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
  private static readonly aside = 0.35;
  private readonly aim: HallAim;
  private readonly way: Way;
  private many = 0;
  private gone: Gone[] = [];
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
    this.way = HallBlast.ways[ability]!;
  }
  static is(id: SpellId): boolean { return id in this.ways; }
  private get far(): number { return this.way.far * this.cast.large; }
  on(tick: number): void {
    for (const one of this.gone) { if (tick >= one.since) { this.runs(one, tick); } }
    this.gone = this.gone.filter(g => (tick - g.since) / HallClock.ticks * this.way.pace < this.far + 1);
    const way = tick < this.ready ? undefined : this.best();
    if (!way) { return; }
    this.rests(tick, this.way.every);
    for (const from of this.around.casters()) {
      for (const turned of Charms.turns(this.cast, false)) { this.goes(from, way, { turned, tick }); }
    }
  }
  // Toward where most of them stand in it.
  private best(): Place | undefined {
    const { around: { player: { at } }, way: { near } } = this, all = this.aim.seen(near * this.cast.large);
    let best: Place | undefined, most = this.least(this.way.least) - 1;
    for (const foe of all) {
      const way = HallSpace.way(at, foe.at), many = all.filter(f => this.in(f, at, way)).length;
      if (many > most) { [best, most] = [way, many]; }
    }
    return best;
  }
  private goes(from: Place, [x, y]: Place, { turned, tick }: { turned: number; tick: number }): void {
    const { around, ability, cast: { when, again, force }, far, way: { pace } } = this;
    const [c, s] = [Math.cos(turned), Math.sin(turned)], way: Place = [x * c - y * s, x * s + y * c];
    for (let n = 0; n <= again; n++) {
      const id = ++this.many, since = tick + Math.round((when + n * 0.6) * HallClock.ticks);
      this.gone.push({ id, from, way, since, force: force / 2 ** n, met: new Set() });
      around.say({ kind: 'casts', id, ability, at: from, way, far, lasts: far / pace });
    }
  }
  private runs({ id, from, way, since, force, met }: Gone, tick: number): void {
    const { around, ability, way: { pace, chills } } = this, out = (tick - since) / HallClock.ticks * pace;
    for (const foe of around.foes()) {
      if (met.has(foe) || HallSpace.far(from, foe.at) - foe.round > out || !this.in(foe, from, way)) { continue; }
      met.add(foe);
      around.falls(ability, foe, { when: `${since}:${id}`, force, from, ...chills && { deep: chills } });
      this.throws(foe, from, way);
    }
  }
  // They are driven together, to where it ends, each keeping a little of how far aside it stood; and one that comes
  // back draws them in to whoever let it go.
  private throws(foe: Body, from: Place, [x, y]: Place): void {
    const { around, ability, cast: { path }, far, way: { back } } = this;
    const [dx, dy] = [foe.at[0] - from[0], foe.at[1] - from[1]];
    const aside = (dy * x - dx * y) * HallBlast.aside, out = path === 'returns' ? 1.4 : far;
    if (path !== 'returns' && !back) { return; }
    const to: Place = [from[0] + x * out - y * aside, from[1] + y * out + x * aside];
    around.throws(foe, HallSpace.way(foe.at, to), HallSpace.far(foe.at, to), { by: ability, heaps: true });
  }
  private in({ at, round }: Body, from: Place, [x, y]: Place): boolean {
    const off = HallSpace.far(from, at), aside = Math.atan2(round, off || 1);
    const on = ((at[0] - from[0]) * x + (at[1] - from[1]) * y) / (off || 1);
    return off - round <= this.far && Math.acos(Math.max(-1, Math.min(1, on))) <= this.way.half + aside
      && this.around.ground.clear(from, at);
  }
}
