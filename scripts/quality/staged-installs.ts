import '../../src/boot/preload';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlaySession } from '../../src/session/play-session';
import { WorldAssembler } from '../../src/world/world-assembler';
import type { Reading } from './walk-timings';

// The situations of the library a new life's country stages, each a module installed at the start (17 to 25 ms and
// 43 KB each on iscoed, 28 December: OR-10375): the most of two countries, held under a cap (QualityBands.capped), not
// by a ratchet, since a country with more going on in it is what they are for.
export class StagedInstalls {
  static readonly seeds = ['iscoed', 's0'];
  static async read(): Promise<Reading> {
    const counts: number[] = [];
    for (const seed of this.seeds) { counts.push((await this.of(seed)).length); }
    return { value: Math.max(...counts), note: this.seeds.map((s, i) => `${s} ${counts[i]!}`).join(', ') };
  }
  static async of(seed: string): Promise<string[]> {
    const world = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'wanderer' });
    const { campaign } = await PlaySession.start(world.path, seed, world.source);
    return campaign.installations.filter(i => i.stagedBy).map(i => i.id);
  }
}
if (import.meta.main) { console.log(await StagedInstalls.read()); }
