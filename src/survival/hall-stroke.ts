import { Charms, type Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallLater } from './hall-later';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// A line in a slot, as Lightning Bolt is: one stroke through all who stand in it, as far as it goes; and stone throws
// it back, as the old books had it. It waits for a file of them, and for no longer than it must.
export class HallStroke extends HallRested implements Stands {
  private static readonly wide = 0.5;
  // How far it goes, how many seconds are from one to the next, and for how many it waits at first; and for how many
  // seconds past its time before it goes at anybody.
  private static readonly long = { far: 12, every: 6.5, least: 4 } as const;
  private static readonly waits = 3.5;
  private static readonly lasts = 0.55;
  // In the first place it waits for no file, and goes from one of them to another: how far off the first may be, and
  // how many seconds there are to the next of them; and how many it comes to, how far it leaps to each after
  // the first, and with how much of its force.
  private static readonly leaps = { far: 8, every: 1, least: 1, most: 4, on: 3.5, force: 0.5 } as const;
  private readonly aim: HallAim;
  private readonly later = new HallLater(0.5);
  private many = 0;
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
  }
  on(tick: number): void {
    const { ticks } = HallClock, { waits } = HallStroke, { every, least } = this.how;
    for (const force of this.later.due(tick)) { this.goes(tick, force); }
    if (!this.due(tick)) { return; }
    const best = this.best();
    if (!best || best.many < (this.by || tick > this.ready + waits * ticks ? 1 : least)) { return; }
    this.gone(tick, every);
    this.later.sets(tick, this.cast);
  }
  private get how(): { far: number; every: number; least: number } {
    return this.often ? HallStroke.leaps : HallStroke.long;
  }
  private get far(): number { return this.how.far * this.cast.large; }
  private best(): { way: Place; many: number } | undefined {
    const { around: { player: { at } } } = this;
    if (this.by) { return { way: HallSpace.way(at, this.by.at), many: 1 }; }
    let best: { way: Place; many: number } | undefined;
    for (const foe of this.aim.seen(this.far)) {
      const way = HallSpace.way(at, foe.at), many = this.met(this.line(at, way)).length;
      if (many > (best?.many ?? 0)) { best = { way, many }; }
    }
    return best;
  }
  private goes(tick: number, force: number): void {
    const { around, cast } = this;
    if (this.often) { this.leaps(tick, force); return; }
    const [x, y] = this.best()?.way ?? around.way();
    for (const from of around.casters()) {
      for (const turned of Charms.turns(cast, false)) {
        const [c, s] = [Math.cos(turned), Math.sin(turned)];
        this.strikes(this.line(from, [x * c - y * s, x * s + y * c]), { from, force, tick });
      }
    }
  }
  // From the nearest to whoever is next to them, and so on; and another of those that go at once, to others.
  private leaps(tick: number, force: number): void {
    const { aim, around, cast: { many } } = this, { most, on, force: part } = HallStroke.leaps;
    for (const from of around.casters()) {
      const had = new Set<Body>();
      for (let n = 0; n < many; n++) {
        const line: Place[] = [from];
        let one = aim.nearest(aim.seen(this.far).filter(f => !had.has(f)), from)[0];
        for (; one && line.length <= most; one = aim.next(one, on, had)) { had.add(one); line.push(one.at); }
        if (line.length > 1) { this.strikes(line, { from, force: force * part, tick }); }
      }
    }
  }
  private strikes(line: readonly Place[], { from, force, tick }: { from: Place; force: number; tick: number }): void {
    const { around, ability } = this, { wide, lasts } = HallStroke, id = ++this.many;
    around.say({ kind: 'casts', id, ability, at: from, line, far: wide, lasts });
    for (const foe of this.met(line)) { around.falls(ability, foe, { when: `${tick}:${id}`, force, from }); }
  }
  private met(line: readonly Place[]): Body[] {
    return this.around.foes().filter(({ at, round }) => line.some((to, i) =>
      i > 0 && HallSpace.past(line[i - 1]!, to, at) <= round + HallStroke.wide));
  }
  // The way of one: to the stone, and back off it with what is left of its length, twice at the most.
  private line(from: Place, way: Place): Place[] {
    const out: Place[] = [from];
    let at = from, [x, y] = way, left = this.far;
    for (let n = 0; n < 3 && left > 0.4; n++) {
      const went = this.went(at, [x, y], left);
      at = [at[0] + x * went, at[1] + y * went];
      out.push(at);
      left -= went + 0.3;
      [x, y] = this.turned(at, [x, y]);
    }
    return out;
  }
  // Which way it goes on off the stone that it has come to.
  private turned(at: Place, [x, y]: Place): Place {
    const ways: readonly Place[] = [[-x, y], [x, -y]], { ground } = this.around;
    return ways.find(([a, b]) => HallSpace.goes(ground, at, [at[0] + a * 0.7, at[1] + b * 0.7])) ?? [-x, -y];
  }
  private went([x, y]: Place, [a, b]: Place, most: number): number {
    const { ground } = this.around, each = 0.25;
    let on = 0;
    while (on < most && HallSpace.goes(ground, [x + a * on, y + b * on], [x + a * (on + each), y + b * (on + each)])) {
      on += each; }
    return Math.max(0, on - 0.1);
  }
}
