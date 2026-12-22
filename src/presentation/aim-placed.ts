import type { CampaignView } from '../campaign-view';
import { type Objective, ModuleWriter } from 'kyr-lang';
import { Processes } from '../process';
import { KnownWays } from './known-ways';

// Where what the aim followed waits on comes true by the company standing somewhere (ProcessView.standing; CL-65). No
// other lead reads such a place, so the hall with the barrow's crown in hand had said the barrow was still to be
// explored. The step is the nearest place the company knows the way to where it would, the company moved there; here,
// where only the night stands in its way, the step is to wait for the day.
export class AimPlaced {
  // The place, or here (to be waited at, for the day), or none: where it comes true so nowhere the company knows.
  static of(campaign: CampaignView, def: Objective): { place: string; day: boolean } | undefined {
    const w = campaign.world, here = w.one('at', campaign.playerActor ?? 'party'), aim = Processes.of(campaign, def);
    // Holding here already, it is come true, and nothing is to be gone to.
    if (!here || !aim.placed || aim.standing(here)) { return undefined; }
    for (const day of w.test(ModuleWriter.call('dark')) ? [false, true] : [false]) {
      if (aim.standing(here, day)) { return { place: here, day }; }
      const to = KnownWays.way(campaign, here, id => aim.standing(id, day), { barred: true })?.legs.at(-1)?.to;
      if (to) { return { place: to, day }; }
    }
    return undefined;
  }
}
