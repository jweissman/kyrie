import { EntityIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

// A walk's "Take your leave" where nobody is addressed any longer: the talk was over with the last thing said in it, or
// with what was done since (TalkOver, OR-13285), and a walk written when to leave was an act of its own goes on. Only
// of somebody spoken with since the leave before it: a step that takes leave of anybody else has come to the wrong
// place, and fails as any step not offered does.
export class LeaveWalked {
  static readonly step = /^(?:(.+): )?Take your leave\b(?: of (.+))?/i;
  // How many commands had been done as the last leave was passed over.
  private from = 0;
  // Whether the step is one, of somebody whose talk is over: whom it names, by any part of their name.
  passes(campaign: CampaignView, step: string): boolean {
    const m = LeaveWalked.step.exec(step), name = (m?.[1] ?? m?.[2])?.toLowerCase();
    if (!m) { return false; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return this.over(campaign, who => !name || !!byId.get(who)?.name.toLowerCase().includes(name));
  }
  over(campaign: CampaignView, is: (who: string) => boolean): boolean {
    const { history, world } = campaign, company = campaign.playerActor ?? 'party';
    if (world.relates('addressed') && world.relatedTo('addressed', company).some(r => is(r.args[0]!))) { return false; }
    const since = history.slice(Math.max(this.from, history.findLastIndex(e => e.action.startsWith('take_leave(')) + 1));
    const spoken = since.flatMap(e => [e.speaker, /^talk_to\(/.test(e.action)
      ? campaign.operator(e.action)?.bindings?.person : undefined]);
    if (!spoken.some(who => !!who && is(who))) { return false; }
    this.from = history.length;
    return true;
  }
}
