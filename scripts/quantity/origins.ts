import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Creation } from '../../web/engine/creation';
import type { PlaySession } from '../../src/session/play-session';
import { HonestPlayer } from '../../test/support/honest-player';
import { BoredomCensus } from '../boredom-census';

// Every life creation offers finds the deep (the owner's play of 28 November: "I kept wandering about looking for a
// dungeon or anything meaningful to do"; OR-1972). The cold-play agents had begun every life by "A new life, at once",
// which is always one reason (the brothers' errand), so a life begun otherwise was never walked. Here each origin the
// creation page offers in a reference country (Creation.generate's own list, never a list kept by hand) is begun on
// each seed and followed by the page's own leads (HonestPlayer, the gold-follower) until the company stands under the
// village: in the crypt under its church, the first way down (DR-510), or at the stair under the fallen stones, the
// second. Given are the moves (the page's steps, each a choice the player makes) and the game minutes it took, or null
// when it never came there within the moves allowed.
export interface Found { seed: string; origin: string; moves: number | null; minutes: number | null; log?: string[] }
export class QuantityOrigins {
  static readonly seeds = ['s0', 's4'];
  static readonly as = 'human/warrior/Wenna';
  // The moves a life is followed for: a first errand and its second step, with room to spare (the band is held well
  // inside it).
  static readonly most = 40;
  static async run(seeds = this.seeds, only?: string[]): Promise<Found[]> {
    const out: Found[] = [];
    for (const seed of seeds) {
      for (const origin of await this.offered(seed)) {
        if (!only?.length || only.includes(origin)) { out.push(await this.one(seed, origin)); }
      }
    }
    return out;
  }
  // The origins the creation page offers on a seed, as it offers them.
  static async offered(seed: string): Promise<string[]> {
    const setting = await new Creation().generate(seed, undefined, NodeBundleSource.shared);
    return (setting.origins ?? []).map(o => o.id);
  }
  static async one(seed: string, origin: string, log = false): Promise<Found> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', this.as, '--origin', origin]));
    const s = journey.session, h = new HonestPlayer(s), ways = this.ways(s), start = BoredomCensus.minutes(s);
    let moves: number | null = null;
    for (let i = 0; i <= this.most && s.campaign.running; i++) {
      if (this.at(s, ways)) { moves = i; break; }
      if (i === this.most || !await h.step().catch(() => false)) { break; }
    }
    return { seed, origin, moves, minutes: moves === null ? null : BoredomCensus.minutes(s) - start,
      ...log ? { log: h.log } : {} };
  }
  // The crypt under the village's church, and the stair under the fallen stones, which the woods' deep place is come
  // down to (Village.crypt, RegionWoods).
  private static ways(s: PlaySession): string[] {
    const stones = s.campaign.module.entities.find(e => e.id.endsWith('_wood_stones'))?.id;
    return stones ? ['_crypt', '_ud'].map(way => stones.replace('_wood_stones', way)) : [];
  }
  private static at(s: PlaySession, ways: string[]): boolean {
    const here = BoredomCensus.here(s);
    return ways.some(way => here === way || here.startsWith(`${way}_`));
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), log = args.includes('--log');
  const seeds = args.filter(a => /^--seeds=/.test(a)).flatMap(a => a.slice(8).split(','));
  const only = args.filter(a => !a.startsWith('--'));
  for (const seed of seeds.length ? seeds : QuantityOrigins.seeds) {
    for (const origin of await QuantityOrigins.offered(seed)) {
      if (only.length && !only.includes(origin)) { continue; }
      const f = await QuantityOrigins.one(seed, origin, log);
      console.log(JSON.stringify({ seed: f.seed, origin: f.origin, moves: f.moves, minutes: f.minutes }));
      if (log) { console.log(f.log!.join('\n')); }
    }
  }
}
