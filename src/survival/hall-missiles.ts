import type { Cast } from '../rules/charms';
import { HallLater } from './hall-later';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body } from './hall-types';

// Magic Missile every few seconds, one to each who is near; or as one is struck, all of them at whoever struck
// (OR-14461). Each is a missile as any other, with all that is on it.
export class HallMissiles extends HallRested implements Stands {
  // So many at once, and one more for every so many levels; how far they look; and how many seconds are between.
  static readonly is = { many: 3, levels: 4, reach: 9, every: 2.6 } as const;
  readonly ability = 'magic_missile';
  private readonly later = new HallLater(0.5);
  constructor(private readonly around: Around, private readonly cast: Cast) { super(); }
  private whom(): readonly Body[] {
    const { around, by } = this, { at } = around.player, { reach } = HallMissiles.is, all = around.foes();
    if (by && all.includes(by)) { return [by]; }
    return all.filter(f => HallSpace.far(f.at, at) <= reach)
      .sort((a, b) => HallSpace.far(a.at, at) - HallSpace.far(b.at, at));
  }
  on(tick: number): void {
    const { around, cast } = this, { many, levels, every } = HallMissiles.is;
    for (const force of this.later.due(tick)) {
      const all = this.whom(), n = (many + Math.floor(around.level() / levels)) * cast.many;
      for (const from of all.length ? around.casters() : []) {
        for (let i = 0; i < n; i++) { around.looses(from, all[i % all.length]!, { ...cast, force }); }
      }
      this.by = undefined;
    }
    if (!this.due(tick) || !this.whom().length) { return; }
    this.gone(tick, every);
    this.later.sets(tick, cast);
  }
}
