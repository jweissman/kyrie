import { Draw } from '../land/draw';
import { RegionKey } from '../region-key';
import { DeepPurposes } from './deep-purposes';
import type { Region } from '../region-writer';
import { SettlementArchetypes } from '../settlement-archetypes';

// The first dungeon of the reference game, drawn (the owner's play of 3 December, OR-7353: "I knew where I could go to
// find a dungeon just by rote … there should be a lot more fundamental variation"). Every seed had put the same barrow
// under the fallen stones, by the same old ride: what lies under the old woods is now drawn from the deep repertoire
// (data/generation/deep/: the Barrow-Kin's barrow, the Delvers' workings, the Water-Wardens' cisterns, the
// Stone-Singers' halls), each written for the woods and each meeting the first dungeon's guarantees (two levels of
// serious resistance with a boss and a cache, the ledge's companion and cache at a secure stair); and the way up to it
// through the woods is drawn from the woods' approaches (data/generation/town/woods.kyrt's `approach` options). Both
// are keyed by the world's seed, so that one world always has the same deep by the same way.
// A country whose own deep work (RegionSites) is of one art has the woods' deep of another, as the town's had been.
// The keys' salts were chosen so that the world gate's three reference lives (s0's barrow, s4's workings and s7's
// barrow, all by the old ride) keep the deep and the way they were measured on, while the page's pool of seeds draws
// four kinds by three ways (test/first-deep-varies).
export class FirstDeep {
  // The kinds the woods may hold, each of the repertoire's, none excluded: every one carries the woods' words (wooded,
  // land.wooded, marks), a vent to the hillside for the second door, and the told words the origins say of it.
  static readonly arts = DeepPurposes.order;
  static readonly approaches = SettlementArchetypes.woods.approaches;
  static readonly salts = { art: 'the-first-deep:27', approach: 'approach:227' };
  private static key(region: Region): string { return region.world ?? RegionKey.of(region); }
  // The art of what lies under the woods: drawn among those the country's own deep work is not.
  static art(region: Region, taken?: string): string {
    return new Draw(`${this.key(region)}:${this.salts.art}`).pick(this.arts.filter(a => a !== taken));
  }
  // The same, the country's own deep work read from its sites.
  static of(region: Region): string { return this.art(region, region.sites.find(x => x.work?.deep)?.work?.art); }
  // The way up through the woods to its mouth (or out over the headland, for the coast's town: SettlementArchetypes).
  static approach(region: Region): string {
    const kind = SettlementArchetypes.of(region.terrain) ?? SettlementArchetypes.woods;
    return new Draw(`${this.key(region)}:${this.salts.approach}`).pick(kind.approaches);
  }
}
