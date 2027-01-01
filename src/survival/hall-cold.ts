import { HallClock } from './hall-clock';
import type { Body, Happening } from './hall-types';

interface Chill { foe: Body; deep: number; until: number }

// Cold that deepens with each hit (DR-737): whoever it comes to goes slower, and slower again; at the third they stand
// frozen for a while. Somebody heavy takes twice as much of it. It wears off by itself, and fire thaws it at once;
// and whoever is frozen can be broken. Mechanisms of this kind are of no one spell, and of magic no more than of arms.
export class HallCold {
  static readonly frozen = 3;
  // How much of its pace is left one at each depth of it; for how many seconds a depth lasts, and for how many one
  // stays frozen; and how wide one is that is heavy.
  private static readonly slow = [1, 0.68, 0.42, 0] as const;
  private static readonly lasts = 3.2;
  private static readonly stands = 2.6;
  private static readonly heavy = 0.7;
  private readonly all = new Map<string, Chill>();
  constructor(private readonly say: (what: Happening) => void) {}
  deep({ fighter: { id } }: Body): number { return Math.floor(this.all.get(id)?.deep ?? 0); }
  frozen(foe: Body): boolean { return this.deep(foe) === HallCold.frozen; }
  chills(foe: Body, by: number, tick: number): void {
    const was = this.all.get(foe.fighter.id)?.deep ?? 0;
    if (was >= HallCold.frozen) { return; }
    const deep = Math.min(HallCold.frozen, was + by * (foe.round < HallCold.heavy ? 1 : 0.5));
    this.goes({ foe, deep, until: HallCold.ends(deep, tick) }, was);
  }
  private static ends(deep: number, tick: number): number {
    return tick + (deep >= this.frozen ? this.stands : this.lasts) * HallClock.ticks;
  }
  private goes(one: Chill, was: number): void {
    const { foe, foe: { fighter: { id } }, deep } = one, now = Math.floor(deep);
    if (deep) { this.all.set(id, one); } else { this.all.delete(id); }
    foe.cold = now ? HallCold.slow[now] : undefined;
    if (now !== Math.floor(was)) { this.say({ kind: 'chills', who: id, deep: now }); }
  }
  // By fire, or as it is broken.
  thaws(foe: Body): void {
    const one = this.all.get(foe.fighter.id);
    if (one) { this.goes({ ...one, deep: 0 }, one.deep); }
  }
  on(tick: number, foes: readonly Body[]): void {
    for (const [id, one] of this.all) {
      if (!foes.includes(one.foe)) { this.all.delete(id); continue; }
      if (tick < one.until) { continue; }
      const deep = one.deep >= HallCold.frozen ? 0 : Math.max(0, one.deep - 1);
      this.goes({ ...one, deep, until: HallCold.ends(deep, tick) }, one.deep);
    }
  }
}
