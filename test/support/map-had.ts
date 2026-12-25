import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';

// The map of the land, had or not, for a spec of something else in a life already begun (DR-409: it is had at the
// fourth level, and from the start by a life begun outside the reference country, Origins.mapped).
export class MapHad {
  // Given, as the fourth level gives it (Earned), to a life of the first.
  static give(c: Campaign): void { this.put(c, 'assert', ['earned']); }
  // Not had yet, in a life that came with it.
  static without(c: Campaign): void { this.put(c, 'retract', ['cameWith', 'earned']); }
  private static put(c: Campaign, kind: 'assert' | 'retract', by: string[]): void {
    const who = c.playerActor ?? 'party';
    c.commitWorld(c.world.apply(by.map(name => ({ kind, call: ModuleWriter.call(name, who, 'the_map') }))));
    c.refreshProjection();
  }
}
