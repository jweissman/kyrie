#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { StockOpenings } from '../../src/world/stock-openings';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { HonestPlayer } from '../../test/support/honest-player';

// The presenter graph's eager oracle over the golden walk and the honest player's walk of a no-lead-round seed
// (OR-9743): every node asked is also worked out whole, nothing kept, and a difference throws (PresenterNode.oracle).
// Says how often each node was worked out, and why, beside the turns walked; exits 1 on a difference.
//   bun scripts/performance/graph-oracle.ts [seed]
class GraphOracle {
  private readonly worked = new Map<string, number>();
  private told(node: string, _key: string, why?: string): void {
    const said = `${node}: ${why?.replace(/written .*/, 'written') ?? 'none kept'}`;
    this.worked.set(said, (this.worked.get(said) ?? 0) + 1);
  }
  async golden(): Promise<number> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    let n = 0;
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); n++; }
    return n;
  }
  async lead(seed: string): Promise<number> {
    const opening = seed === 'iscoed' ? GoldenWalk.opening : StockOpenings.none;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
      '--opening', opening]));
    const s = journey.session, h = new HonestPlayer(s);
    let n = 0;
    for (let i = 0; i < 100 && s.campaign.running; i++, n++) {
      try { if (!await h.step()) { break; } } catch (e) {
        if (String(e).includes('worked out whole')) { throw e; }
        break;
      }
    }
    return n;
  }
  async run(seed: string): Promise<void> {
    PresenterNode.oracle = true;
    PresenterNode.told = this.told.bind(this);
    const golden = await this.golden(), lead = await this.lead(seed);
    console.log(`The graph equals the whole: ${golden} turns of the golden walk, ${lead} steps on ${seed}.`);
    for (const [k, v] of [...this.worked].sort((a, b) => b[1] - a[1])) { console.log(`  ${k}: ${v}`); }
  }
}

if (import.meta.main) { await new GraphOracle().run(process.argv[2] ?? 'a1'); }
