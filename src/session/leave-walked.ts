import { EntityIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

// A walk's "Take your leave" where the talk is over already: with the last thing said in it, or with what was done
// since (CampaignEvent.parted: TalkOver, OR-13285). A walk written when to leave was an act of its own goes on. Only of
// somebody whose talk was over since the step before it that passed: a step that takes leave of anybody else has come
// to the wrong place, and fails as any step not offered does.
export class LeaveWalked {
  static readonly step = /^\^?(?:(.+): )?Take your leave\b(?: of ([^$]+))?/i;
  // How many commands had been done as the last leave was passed over.
  private from = 0;
  // Whom the step names, by any part of their name, where it names anybody.
  static named(step: string): string | undefined {
    const m = this.step.exec(step);
    return (m?.[1] ?? m?.[2])?.toLowerCase();
  }
  static is(campaign: CampaignView, who: string, name?: string): boolean {
    return !name || !!EntityIndex.of(campaign.module.entities).byId.get(who)?.name.toLowerCase().includes(name);
  }
  // Whether the step is one, of somebody whose talk is over.
  passes(campaign: CampaignView, step: string): boolean {
    const name = LeaveWalked.named(step);
    return LeaveWalked.step.test(step) && this.over(campaign, who => LeaveWalked.is(campaign, who, name));
  }
  over({ history }: Pick<CampaignView, 'history'>, is: (who: string) => boolean): boolean {
    if (!history.slice(this.from).some(e => e.parted?.some(is))) { return false; }
    this.from = history.length;
    return true;
  }
}
