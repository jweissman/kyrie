import type { Arena } from './arena-types';
import { DrownedWheel } from './drowned-wheel';
import { GreatHall } from './great-hall';
import { HallOfTheTree } from './hall-of-the-tree';
import { StandingStones } from './standing-stones';

// Every place there is to fight in, by its kind: each is laid out from a key, and another key gives another of it.
export class Arenas {
  private static readonly by = new Map<string, { of(key: string): Arena }>([['great-hall', GreatHall],
    ['drowned-wheel', DrownedWheel], ['standing-stones', StandingStones], ['hall-of-the-tree', HallOfTheTree]]);
  static readonly kinds: readonly string[] = [...this.by.keys()];
  static of(kind: string, key: string): Arena {
    const one = this.by.get(kind);
    if (!one) { throw new Error(`There is no arena called ${kind}: there are ${this.kinds.join(', ')}`); }
    return one.of(key);
  }
}
