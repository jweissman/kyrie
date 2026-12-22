import type { CampaignView } from '../campaign-view';
import type { Objective, Predicate } from 'kyr-lang';
import { Undertakings } from './undertakings';
import type { CompanyRecall } from './company-recall';

// An act done again and again for an aim that counts (OR-8094; the owner, 9 December: gold paths "in circles"): the
// commoner's living holds while wages(party) < 20, and a day's hire adds three; done once, the hire had counted as
// done at the store (Glance.done), so the store led nothing for the aim, the page led away toward the headland, the
// aim led back, and round four times, a torch bought each time. An act whose own changes increase what the followed
// aim's condition counts toward a number is never done for the aim while the aim holds: doing it again is the step.
export class AimRepeats {
  static of(campaign: CampaignView, command: string): boolean {
    const def: Objective | undefined = Undertakings.followed(campaign);
    if (!def) { return false; }
    const counted = this.counted(def.when);
    if (!counted.size) { return false; }
    const schema = command.split('(')[0]!, act = campaign.module.actions.find(a => a.id === schema);
    return !!act?.success.some(c => c.kind === 'increase' && counted.has(c.call.name));
  }
  // Whether an act done here for the aim is still its step: tried and not come off (CompanyRecall.missed, OR-241), or
  // one the aim counts on doing again.
  static again(campaign: CampaignView, recall: CompanyRecall, here: string, command: string): boolean {
    return recall.missed(here, command) || this.of(campaign, command);
  }
  // What the condition counts toward a number while it holds (a measure < n, or <= n), under its ands.
  private static counted(p: Predicate): Set<string> {
    if (p.kind === 'and') { return new Set([...this.counted(p.left), ...this.counted(p.right)]); }
    return p.kind === 'compare' && ['<', '<='].includes(p.operator) && p.left.kind === 'call'
      && p.right.kind === 'number' ? new Set([p.left.name]) : new Set();
  }
}
