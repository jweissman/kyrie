import { Coats } from '../rules/coats';
import { HallClock } from './hall-clock';
import type { Body, Happening } from './hall-types';

interface Chill { foe: Body; deep: number; until: number }

// What the cold that lies on somebody does to them in the hall (DR-737): they go slower, and slower again; and at the
// depth of three they stand frozen for a while. How deep it lies is a condition of theirs as any other is (Coats), so
// that whatever is cold lays it, fire takes it away, and a heavy blow breaks it; here it is seen, and wears off.
export class HallCold {
  static readonly frozen = Coats.kinds.rimed.most;
  // How much of its pace is left one at each depth of it; for how many seconds a depth lasts, and for how many one
  // stays frozen; and how wide one is that is heavy, who takes half as much of it.
  private static readonly slow = [1, 0.68, 0.42, 0] as const;
  private static readonly lasts = 3.2;
  private static readonly stays = 2.6;
  private static readonly heavy = 0.7;
  private readonly all = new Map<string, Chill>();
  constructor(private readonly say: (what: Happening) => void) {}
  static deep({ fighter }: Body): number { return Math.floor(Coats.on(fighter, 'rimed')); }
  static stands(foe: Body): boolean { return this.deep(foe) >= this.frozen; }
  // How much deeper so much of it goes in one.
  static takes({ round }: Body, much: number): number { return much * (round < this.heavy ? 1 : 0.5); }
  on(tick: number, foes: readonly Body[]): void {
    for (const [id, { foe }] of this.all) { if (!foes.includes(foe)) { this.all.delete(id); } }
    for (const foe of foes) {
      const { fighter, fighter: { id } } = foe, was = this.all.get(id), deep = Coats.on(fighter, 'rimed');
      if (deep !== (was?.deep ?? 0)) { this.goes({ foe, deep, until: HallCold.ends(deep, tick) }, was?.deep ?? 0); }
      else if (was && tick >= was.until) { this.wears(was, tick); }
    }
  }
  private static ends(deep: number, tick: number): number {
    return tick + (deep >= this.frozen ? this.stays : this.lasts) * HallClock.ticks;
  }
  private wears({ foe, deep: was }: Chill, tick: number): void {
    const deep = was >= HallCold.frozen ? 0 : Math.max(0, was - 1);
    Coats.thins(foe.fighter, 'rimed', deep);
    this.goes({ foe, deep, until: HallCold.ends(deep, tick) }, was);
  }
  private goes(one: Chill, was: number): void {
    const { foe, foe: { fighter: { id } }, deep } = one, now = Math.floor(deep);
    if (deep) { this.all.set(id, one); } else { this.all.delete(id); }
    foe.cold = now ? HallCold.slow[now] : undefined;
    if (now !== Math.floor(was)) { this.say({ kind: 'chills', who: id, deep: now }); }
  }
}
