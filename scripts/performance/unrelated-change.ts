#!/usr/bin/env bun
import { PlayTool } from '../../src/cli/play-tool';
import { GoldenWalk } from '../../test/support/golden-walk';
import { PlayerView } from '../../src/presentation/player-view';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { ScreenModel } from '../../src/ui/screen-model';
import { ModuleWriter, type World } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';

// The layers asked again after one fact is changed (OR-8596; inner-loop-2026-12-18.md, "The layers measured apart"):
// the golden walk at its start, then, N times (default 40), the fact asserted or retracted in turn and committed, and
// the legal actions, the frame's rows, what is perceived and the screen each asked once after it, each timed apart
// (each on its own change, so that none is found kept by another's ask). Medians in ms, and each kept (asked again
// with no change) for the floor. The default fact, knows(party, region__bench_fact), is read by the legal actions at
// the grain they are kept by (knows(party, ·), picked by its first place) and by what the company knows; one no layer
// reads is knows(region__nobody, region__bench_fact).
//   [N=n] [FACT=<relation>,<arg>,…] bun scripts/performance/unrelated-change.ts
type Committing = { commit(world: World): void };
class UnrelatedChange {
  private static flip(campaign: Campaign, on: boolean): void {
    const call = ModuleWriter.call(...UnrelatedChange.fact as [string, ...string[]]);
    const world = campaign.world.apply([{ kind: on ? 'assert' : 'retract', call }]);
    (campaign as unknown as Committing).commit(world);
  }
  // The fact changed (FACT=<relation>,<arg>,…): by default the one measured on 18 December.
  private static readonly fact = (process.env.FACT ?? 'knows,party,region__bench_fact').split(',');
  private static rows(campaign: Campaign): unknown { return PlayerFrame.of(campaign).rows; }
  private static median(xs: number[]): number { return [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!; }
  static async main(): Promise<number> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const campaign = journey.session.campaign, n = Number(process.env.N ?? 40);
    const layers: [string, () => unknown][] = [
      ['offered', campaign.offered.bind(campaign)],
      ['frame rows', UnrelatedChange.rows.bind(null, campaign)],
      ['observe', PlayerView.observe.bind(PlayerView, campaign)],
      ['screen', ScreenModel.build.bind(ScreenModel, campaign)],
    ];
    for (const [, ask] of layers) { ask(); }
    console.log(`world: ${campaign.world.module.entities.length} entities, ${campaign.offered().length} acts on offer`);
    let on = false;
    for (const [name, ask] of layers) {
      const changed: number[] = [], kept: number[] = [];
      for (let i = 0; i < n; i++) {
        on = !on; UnrelatedChange.flip(campaign, on);
        let t0 = performance.now(); ask(); changed.push(performance.now() - t0);
        t0 = performance.now(); ask(); kept.push(performance.now() - t0);
      }
      console.log(`${name}: after the change ${UnrelatedChange.median(changed).toFixed(3)} ms, kept ${(1000 * UnrelatedChange.median(kept)).toFixed(1)} µs`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(await UnrelatedChange.main()); }
