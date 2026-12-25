import { EntityIndex } from 'kyr-lang';
import { AimAnswer, type Answer } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { HeldLead } from './held-lead';
import { Promotion } from './promotion';
import { SiteOutsides } from './site-outsides';
import { Undertakings } from './undertakings';

// An aim set aside because it waited on more than the company was, more hands or more seasoning, is come back to once
// it waits on them no longer (OR-11543). Fourteen led lives of twenty had set the undertaking they chose aside for
// other work, and three came back to it: a warrior of s0 with Thea beside her from her twenty-seventh move followed it
// again at her ninety-eighth, when nothing else led.
// What it waited on is reckoned where the page said so, wherever the company now stands (AimAside.kept), of the company
// as it is now: standing in the taproom, the barrow's crown had seemed to wait on nothing.
export class AimAgain {
  // The one last set aside that waits no longer and has a step to take now, before the step of the aim followed
  // meanwhile, and why. Taken up by the player's own press (HeldActs.follow), never for them.
  static led({ campaign, screen, acts }: AimCase): Answer | undefined {
    const { aside = [], waited = {} } = campaign.following ?? {};
    for (const id of aside.toReversed()) {
      const was = waited[id], open = was && !AimAside.waits(campaign, id, was);
      const row = open ? HeldLead.taking(campaign, screen, id) : undefined;
      if (row) {
        const led = { ...row, continues: true as const }, now = campaign.readout.partyIds.length;
        return { acts: [led, ...AimAnswer.plain(acts, row.choice)].slice(0, Promotion.all),
          continuance: { kind: 'gilded', witness: row.choice, need: true,
            said: `${this.why(now, was!.hands)}: ${this.named(campaign, id)} can be tried again.` } };
      }
    }
    return undefined;
  }
  private static readonly counted = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  private static why(now: number, were: number): string {
    return now > were ? `There are ${this.counted[now] ?? now} of you now`
      : 'What kept you from it is no longer more than the company can take';
  }
  // The site the aim goes into, or the place its next step is at, by name.
  private static named(campaign: AimCase['campaign'], id: string): string {
    const place = AimAside.whither(Undertakings.as(campaign, id)), { byId } = EntityIndex.of(campaign.module.entities);
    const site = place && SiteOutsides.siteOf(byId, place);
    return byId.get(site ?? place ?? '')?.name ?? 'it';
  }
}
