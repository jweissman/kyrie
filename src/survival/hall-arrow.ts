import { Charms, type Cast, type Step } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallLater } from './hall-later';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

interface Sent { tick: number; force: number; on: readonly Step[]; had: Set<Body> }
interface Flies extends Sent { id: number; to: Body; from: Place }

// Acid Arrow in a slot: at whoever has the most left of them and has none on them yet. It clings, and eats at them for
// as many rounds as the books say, while one goes elsewhere.
export class HallArrow extends HallRested implements Stands {
  private static readonly reach = 10;
  private static readonly every = 3;
  private static readonly pace = 11;
  private static readonly springs = 5;
  private readonly aim: HallAim;
  private readonly later = new HallLater(0.5);
  private many = 0;
  private flies: Flies[] = [];
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
  }
  private static clings({ fighter: { statuses } }: Body): boolean { return statuses.some(s => s.id === 'acid_clinging'); }
  private whom(): Body[] {
    const { aim, cast: { large } } = this;
    const all = aim.strongest(aim.seen(HallArrow.reach * large).filter(f => !HallArrow.clings(f))), { by } = this;
    return by && all.includes(by) ? [by, ...all.filter(f => f !== by)] : all;
  }
  on(tick: number): void {
    const { around, cast } = this;
    for (const one of this.flies.filter(f => tick >= f.tick)) { this.lands(one, tick); }
    this.flies = this.flies.filter(f => tick < f.tick);
    for (const force of this.later.due(tick)) {
      const all = this.whom();
      for (const from of all.length ? around.casters() : []) {
        for (let n = 0; n < cast.many; n++) {
          this.looses(from, all[n % all.length]!, { tick, force, on: cast.on, had: new Set() });
        }
      }
    }
    if (!this.due(tick) || !this.whom().length) { return; }
    this.gone(tick, HallArrow.every);
    this.later.sets(tick, cast);
  }
  private looses(from: Place, to: Body, { tick, ...sent }: Sent): void {
    const id = ++this.many, lasts = Math.max(0.1, HallSpace.far(from, to.at) / HallArrow.pace);
    sent.had.add(to);
    this.flies.push({ ...sent, id, to, from, tick: tick + Math.round(lasts * HallClock.ticks) });
    this.around.say({ kind: 'casts', id, ability: this.ability, at: from, line: [from, to.at], to: to.fighter.id, far: 0,
      lasts });
  }
  private lands({ id, to, from, force, on, had }: Flies, tick: number): void {
    const { around, aim } = this;
    if (!around.foes().includes(to)) { return; }
    around.falls(this.ability, to, { when: `${tick}:${id}`, force, from });
    const next = Charms.next(on, force);
    for (let n = 0; n < (next?.many ?? 0); n++) {
      const other = aim.next(to, HallArrow.springs, had);
      if (other) { this.looses(to.at, other, { tick, force: next!.force, on: next!.on, had }); }
    }
  }
}
