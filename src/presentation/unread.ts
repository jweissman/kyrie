import type { CampaignView } from '../campaign-view';
import { type Objective, EntityIndex, ItemNames } from 'kyr-lang';
import { Processes } from '../process';
import { Means } from './means';
import { CompanySenses } from './company-senses';

// What the aim followed waits on to be learned at a place, behind a thing the company cannot change, as the process
// says it (ProcessWaits.barred: the road-grant, wanting lore). As a shut way is (Shut), no step, and the need says so.
export interface Unreadable { thing: string; name: string; needs: readonly string[] }
export class Unread {
  static at(campaign: CampaignView, place: string, def: Objective): Unreadable | undefined {
    const bar = Processes.of(campaign, def).waitsOn.barred.find(b => b.at === place);
    return bar && { thing: bar.thing, needs: bar.needs,
      name: CompanySenses.label(campaign, bar.thing) };
  }
  // "The road-grant in the press: it wants lore, and the company has none of it."
  static said(campaign: CampaignView, u: Unreadable): string {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const named = u.needs.map(n => Means.item(campaign.catalog, n)
      ? ItemNames.called(Means.item(campaign.catalog, n)!)
      : (byId.has(n) ? CompanySenses.label(campaign, n) : n.replace(/_/g, ' ')).toLowerCase());
    const list = named.length > 1 ? `${named.slice(0, -1).join(', ')} or ${named.at(-1)}` : named[0] ?? 'more';
    return `${u.name.charAt(0).toUpperCase()}${u.name.slice(1)}: it wants ${list}, and the company has none of it.`;
  }
}
