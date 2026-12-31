#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PerceivedParts } from '../../src/presentation/perceived-parts';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { ContinuityCensus } from '../continuity-census';

// What the company perceives, assembled from its parts (PerceivedParts, OR-8596), held to the same perception worked
// out whole, with nothing kept, at every perception of the golden walk and of the continuity census's walks: the
// perceptions compared, those that differed (by their fields), and how often each part was worked out again.
//   [CENSUS=0] scripts/machine/heavy.sh bun scripts/performance/perceive-oracle.ts
class PerceiveOracle {
  private static readonly worked = new Map<string, number>();
  private static told(key: string): void {
    const part = key.split('\u0000')[0]!;
    if (['sensed', 'carried', 'members'].includes(part)) { this.worked.set(part, (this.worked.get(part) ?? 0) + 1); }
  }
  private static said(walk: string): void {
    const at = PerceivedParts.compared;
    console.log(`${walk}: ${at.perceptions} perceptions compared, ${at.differed.length} differed`
      + `${at.differed.length ? `: ${[...new Set(at.differed)].join('; ')}` : ''}; worked out again `
      + [...this.worked].map(([k, n]) => `${k} ${n}`).join(', '));
  }
  static async main(): Promise<number> {
    PerceivedParts.oracle = true;
    KeptParts.told = this.told.bind(this);
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
    this.said('golden walk');
    if (process.env.CENSUS !== '0') { await ContinuityCensus.main([]); this.said('and the continuity census'); }
    return PerceivedParts.compared.differed.length ? 1 : 0;
  }
}

if (import.meta.main) { process.exit(await PerceiveOracle.main()); }
