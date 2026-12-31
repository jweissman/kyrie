import { afterEach, describe, expect, it } from 'bun:test';
import { CampaignTick } from '../src/campaign/campaign-tick';
import { ReachTool } from '../src/cli/reach-tool';

// The world's rules as an act wakes them (AX-10), held to a fresh oracle: played with every rule asked and solved
// afresh in every pass (CampaignTick.afresh), and played as the game plays it, each rule passed over where what it
// reads is unwritten, over the reach walks of adventures. The seeded worlds the automated player plays are read in
// test/quiet-watches, and the warrior's golden walk, at every line the same rules firing in the same order for the same
// bindings with the same changes and the world after it holding the same facts, in test/rule-wakes-watches, each on the
// plays of them that it holds besides (OR-9510, OR-13824).
class Fired {
  // An adventure's reach walk, as `kyrie verify` walks it: what it reached and every rule that fired. Played once
  // before, unwatched: a campaign's first start in a process settles the world its later starts begin from (its
  // ways opened at the start fire once, then not again), so each walk compared is a later one.
  static async reached(campaign: string, afresh: boolean): Promise<string[]> {
    CampaignTick.afresh = afresh;
    const fired: string[] = [];
    CampaignTick.witness = (rule, changes) => { fired.push(`${rule}: ${changes.join(' ')}`); };
    const { reach } = await ReachTool.run(`data/campaigns/${campaign}.campaign.json`, 'verify', 120);
    return [JSON.stringify(reach), ...fired];
  }
}
describe("the world's rules, woken by what an act wrote", () => {
  afterEach(() => { CampaignTick.afresh = false; CampaignTick.witness = undefined; });
  // Wellspring's walk had stopped at its first step for a rule that reads nothing (OR-722) where the golden walk and
  // the seeded worlds never met one. All 36 campaigns' walks were held the same so on 25 November; these four here.
  it('fire as a fresh pass fires them over the reach walks verify takes of adventures', async () => {
    for (const campaign of ['the-lull', 'hessel', 'windfall', 'goingbank']) {
      await Fired.reached(campaign, true);
      const fresh = await Fired.reached(campaign, true), kept = await Fired.reached(campaign, false);
      expect({ campaign, kept }).toEqual({ campaign, kept: fresh });
      expect([campaign, kept.length > 50]).toEqual([campaign, true]);
    }
  }, 300000);
});
