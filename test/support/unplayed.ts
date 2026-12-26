import type { World } from 'kyr-lang';
import { CampaignTick, type RuleHost } from '../../src/campaign/campaign-tick';

// A world nobody is playing, moved on a watch at a time (OR-11898): the world, its bound rules with it, the watch it
// stands at and the seed its clock's dice are drawn from, given by whoever opens it, and nothing else.
export class Unplayed implements RuleHost {
  constructor(public world: World, private at: Parameters<typeof CampaignTick.clock>[1]) {}
  get module() { return this.world.module; }
  commitPaid(world: World) { this.world = world; }
  watch(): this {
    this.at = { ...this.at, elapsed: this.at.elapsed + 1 };
    this.world = this.world.apply(CampaignTick.clock(this.world, this.at));
    CampaignTick.rules(this, []);
    return this;
  }
}
