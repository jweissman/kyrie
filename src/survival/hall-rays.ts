import { Charms, type Cast, type Step } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallLater } from './hall-later';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// How a ray goes: how many seconds from one to the next; how far; how long it is seen; how much it chills; at which
// levels there is one more of it at once; with how much of its force; and how near to whoever it
// strikes others are chilled too. often: in the first place.
interface Way { every: number; reach: number; lasts: number; chills?: number; more: readonly number[]; force?: number;
  spreads?: number; often: Partial<Way> }
interface Struck { force: number; tick: number; on: readonly Step[]; had: Set<Body> }

// A ray in a slot: straight, at once, at one. Scorching Ray is for whoever has the most left of them, and is seldom;
// Ray of Frost is a line that is held on the nearest that is not frozen yet, and goes on through: the first has the
// harm of it, and all that it crosses are chilled. In the first place there are more of them, and
// less is in each: those of frost harm all that they cross; and those of heat go at the nearest who does not burn yet,
// so that one after another takes fire.
export class HallRays extends HallRested implements Stands {
  private static readonly ways: Readonly<Partial<Record<SpellId, Way>>> = {
    scorching_ray: { every: 3.4, reach: 9, lasts: 0.5, more: [7, 11],
      often: { every: 0.75, reach: 7, lasts: 0.25, force: 0.5, more: [2, 4, 6, 9] } },
    ray_of_frost: { every: 0.75, reach: 7, lasts: 0.85, chills: 1, more: [],
      often: { more: [3, 6, 9, 12], chills: 1.5, spreads: 1.2 } },
  };
  private static readonly springs = 4.5;
  private readonly aim: HallAim;
  private readonly later = new HallLater(0.4);
  private many = 0;
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
  }
  private get way(): Way {
    const way = HallRays.ways[this.ability]!;
    return this.often ? { ...way, ...way.often } : way;
  }
  static is(id: SpellId): boolean { return id in this.ways; }
  on(tick: number): void {
    for (const force of this.later.due(tick)) { this.goes(tick, force); }
    if (!this.due(tick) || !this.whom().length) { return; }
    this.gone(tick, this.way.every);
    this.later.sets(tick, this.cast);
  }
  private whom(): Body[] {
    const { aim, around, by, way: { reach, chills } } = this, all = aim.seen(reach * this.cast.large);
    if (by && all.includes(by)) { return [by, ...all.filter(f => f !== by)]; }
    if (!chills && this.often) { return aim.nearest(all).sort((a, b) => +around.alight(a) - +around.alight(b)); }
    return chills ? aim.nearest(all.filter(f => around.cold(f) < 3)) : aim.strongest(all);
  }
  private goes(tick: number, force: number): void {
    const { around, way: { more, force: part = 1 }, cast } = this, all = this.whom(), level = around.level();
    const many = (1 + more.filter(l => level >= l).length) * cast.many;
    for (const from of all.length ? around.casters() : []) {
      // Where there are more of them than foes, they go at the first again.
      for (let n = 0; n < many; n++) {
        this.strikes(from, all[n % all.length]!, { force: force * part, tick, on: cast.on, had: new Set() });
      }
    }
  }
  private strikes(from: Place, foe: Body, { force, tick, on, had }: Struck): void {
    const { around, aim, ability, way: { lasts, chills, spreads = 0 } } = this, id = ++this.many;
    const { at, fighter: { id: to } } = foe;
    had.add(foe);
    around.say({ kind: 'casts', id, ability, at: from, line: [from, chills ? this.end(from, at) : at], to, far: 0, lasts });
    around.falls(ability, foe, { when: `${tick}:${id}`, force, from });
    for (const one of chills ? this.crossed(from, at) : []) {
      around.chills(one, one === foe ? chills! : chills! / 2);
      if (this.often && one !== foe) { around.falls(ability, one, { when: `${tick}:${id}:${one.fighter.id}`, force, from }); }
    }
    for (const one of spreads ? around.foes() : []) {
      if (one !== foe && HallSpace.far(one.at, at) <= spreads) { around.chills(one, chills! / 2); }
    }
    const next = Charms.next(on, force);
    for (let n = 0; n < (next?.many ?? 0); n++) {
      const other = aim.next(foe, HallRays.springs, had);
      if (other) { this.strikes(at, other, { force: next!.force, tick, on: next!.on, had }); }
    }
  }
  // Where a line comes to that goes on through a place, as far as it reaches or as the first stone.
  private end(from: Place, at: Place): Place {
    const { around: { ground }, way: { reach } } = this, [x, y] = HallSpace.way(from, at);
    let off = HallSpace.far(from, at);
    for (; off < reach && ground.clear(from, [from[0] + x * (off + 0.5), from[1] + y * (off + 0.5)]); off += 0.5) {
      /* on */ }
    return [from[0] + x * off, from[1] + y * off];
  }
  private crossed(from: Place, at: Place): Body[] {
    const end = this.end(from, at), [x, y] = HallSpace.way(from, at), far = HallSpace.far(from, end);
    return this.around.foes().filter(({ at: [a, b], round }) => {
      const on = (a - from[0]) * x + (b - from[1]) * y;
      return on > 0 && on < far && Math.abs((a - from[0]) * y - (b - from[1]) * x) < round + 0.15;
    });
  }
}
