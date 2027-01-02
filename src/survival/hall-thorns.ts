import { Charms, type Cast } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body } from './hall-types';

// A spell that is always about whoever plays (DR-758): it goes off at whoever strikes them by hand, and at nobody else,
// with a small part of its force; and what it is does the rest, as a fire sets them alight.
export class HallThorns implements Stands {
  // What part of its force each answer has; how near whoever strikes must stand, and how near to them the others that
  // it reaches as it is widened; how far it goes on, from one to the next; and how wide it lies about one as it
  // lingers, and how many times in a second it tells there.
  static readonly is = { force: 0.12, near: 3.2, beside: 1.5, on: 3.5, about: 1.4, often: 2 } as const;
  // What some do there besides their harm: how deep the cold of it is; and how far it throws whoever strikes.
  private static readonly more: Readonly<Record<string, { chills?: number; back?: number }>> = {
    ray_of_frost: { chills: 1 }, cone_of_cold: { chills: 2 }, gust_of_wind: { back: 5 } };
  private many = 0;
  private until = -Infinity;
  constructor(readonly ability: string, private readonly around: Around, private readonly cast: Cast) {}
  on(tick: number): void {
    const { around, around: { player: { at } } } = this, { about, often } = HallThorns.is;
    if (tick >= this.until || tick % (HallClock.ticks / often) !== 0) { return; }
    for (const foe of around.foes()) {
      if (HallSpace.far(foe.at, at) - foe.round >= about || around.alight(foe)) { continue; }
      this.meets(foe, this.cast.force / 2);
    }
  }
  blown(by: Body, tick: number): void {
    const { around: { player: { at } }, cast } = this, { near } = HallThorns.is;
    if (HallSpace.far(by.at, at) - by.round > near) { return; }
    const met = new Set([by]), { far } = this;
    if (far) { for (const foe of this.next(by, far, met)) { met.add(foe); } }
    for (const foe of this.next(by, Infinity, met).slice(0, cast.many - 1)) { met.add(foe); }
    for (const foe of [...met]) { this.meets(foe, cast.force * cast.many); }
    this.goesOn(by, met);
    if (cast.stays) { this.until = tick + cast.stays * HallClock.ticks; }
  }
  // How far about whoever struck it reaches, where it is larger than it was.
  private get far(): number { return this.cast.large > 1 ? HallThorns.is.beside * this.cast.large : 0; }
  // All who are so near to one, the nearest first.
  private next({ at }: Body, far: number, had: ReadonlySet<Body>): Body[] {
    return this.around.foes().filter(f => !had.has(f) && HallSpace.far(f.at, at) <= far)
      .sort((a, b) => HallSpace.far(a.at, at) - HallSpace.far(b.at, at));
  }
  private goesOn(from: Body, met: Set<Body>): void {
    let at = from, step = Charms.next(this.cast.on, this.cast.force);
    while (step) {
      const some = this.next(at, HallThorns.is.on, met).slice(0, step.many);
      if (!some[0]) { return; }
      for (const foe of some) { met.add(foe); this.meets(foe, step.force); }
      [at, step] = [some[0], Charms.next(step.on, step.force)];
    }
  }
  private meets(foe: Body, force: number): void {
    const { around } = this, { player: { at, fighter: { id } } } = around, when = `thorns:${++this.many}`;
    around.say({ kind: 'answers', who: id, on: foe.fighter.id, ability: this.ability, from: at, at: foe.at });
    around.falls(this.ability, foe, { when, force: force * HallThorns.is.force });
    const { chills, back } = HallThorns.more[this.ability] ?? {};
    if (chills) { around.chills(foe, chills); }
    if (back) { around.throws(foe, HallSpace.way(at, foe.at), back); }
  }
}
