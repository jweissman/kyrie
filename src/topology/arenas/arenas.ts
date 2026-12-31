import type { Arena } from './arena-types';
import { DrownedWheel } from './drowned-wheel';
import { GreatHall } from './great-hall';
import { StandingStones } from './standing-stones';

// Every place there is to fight in, by its kind: each is laid out from a key, and another key gives another of it.
export class Arenas {
  private static readonly by = { 'great-hall': GreatHall, 'drowned-wheel': DrownedWheel,
    'standing-stones': StandingStones } as const;
  static readonly kinds = Object.keys(this.by) as readonly (keyof typeof Arenas.by)[];
  static of(kind: string, key: string): Arena {
    const one = this.by[kind as keyof typeof Arenas.by];
    if (!one) { throw new Error(`There is no arena called ${kind}: there are ${this.kinds.join(', ')}`); }
    return one.of(key);
  }
}
