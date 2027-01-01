import { Charms, type Cast, type Step } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallLater } from './hall-later';
import { HallRested } from './hall-rested';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// How a ray goes: how many seconds from one to the next; how far; how long it is seen; how much it chills; and at which
// levels there is one more of it at once.
interface Way { every: number; reach: number; lasts: number; chills?: number; more: readonly number[] }
interface Struck { force: number; tick: number; on: readonly Step[]; had: Set<Body> }

// A ray in a slot: straight, at once, at one. Scorching Ray is for whoever has the most left of them, and is seldom;
// Ray of Frost for the nearest that is not frozen yet, and hardly ever stops.
export class HallRays extends HallRested implements Stands {
  private static readonly ways: Readonly<Partial<Record<SpellId, Way>>> = {
    scorching_ray: { every: 3.4, reach: 9, lasts: 0.5, more: [7, 11] },
    ray_of_frost: { every: 0.75, reach: 7, lasts: 0.34, chills: 1, more: [] },
  };
  private static readonly springs = 4.5;
  private readonly aim: HallAim;
  private readonly way: Way;
  private readonly later = new HallLater(0.4);
  private many = 0;
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
    this.way = HallRays.ways[ability]!;
  }
  static is(id: SpellId): boolean { return id in this.ways; }
  on(tick: number): void {
    for (const force of this.later.due(tick)) { this.goes(tick, force); }
    if (tick < this.ready || !this.whom().length) { return; }
    this.rests(tick, this.way.every);
    this.later.sets(tick, this.cast);
  }
  private whom(): Body[] {
    const { aim, around, way: { reach, chills } } = this, all = aim.seen(reach * this.cast.large);
    return chills ? aim.nearest(all.filter(f => around.cold(f) < 3)) : aim.strongest(all);
  }
  private goes(tick: number, force: number): void {
    const { around, way: { more }, cast } = this, all = this.whom(), level = around.level();
    const many = (1 + more.filter(l => level >= l).length) * cast.many;
    for (const from of all.length ? around.casters() : []) {
      // Where there are more of them than foes, they go at the first again.
      for (let n = 0; n < many; n++) {
        this.strikes(from, all[n % all.length]!, { force, tick, on: cast.on, had: new Set() });
      }
    }
  }
  private strikes(from: Place, foe: Body, { force, tick, on, had }: Struck): void {
    const { around, aim, ability, way: { lasts, chills } } = this, { at, fighter: { id: to } } = foe, id = ++this.many;
    had.add(foe);
    around.say({ kind: 'casts', id, ability, at: from, line: [from, at], to, far: 0, lasts });
    around.falls(ability, foe, { when: `${tick}:${id}`, force, from });
    if (chills) { around.chills(foe, chills); }
    const next = Charms.next(on, force);
    for (let n = 0; n < (next?.many ?? 0); n++) {
      const other = aim.next(foe, HallRays.springs, had);
      if (other) { this.strikes(at, other, { force: next!.force, tick, on: next!.on, had }); }
    }
  }
}
