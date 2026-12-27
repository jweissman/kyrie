import { EntityIndex, ItemNames } from 'kyr-lang';
import type { Recourse } from '../process';
import { Means } from './means';
import { CompanySenses } from './company-senses';
import type { PlayerRevision } from './player-revision';

// What the aim followed waits on to be learned at a place, in a thing the company cannot change (the runtime's record:
// Recourses.unread), said: "The road-grant in the press: it wants lore, and the company has none of it." As a shut way
// is (Shut), no step, and the need says so.
export class Unread {
  static said(campaign: PlayerRevision['campaign'], { what, needs = [] }: Recourse): string {
    const byId = EntityIndex.of(campaign.module.entities).byId, name = CompanySenses.label(campaign, what);
    const named = needs.map(n => Means.item(campaign.catalog, n)
      ? ItemNames.called(Means.item(campaign.catalog, n)!)
      : (byId.has(n) ? CompanySenses.label(campaign, n) : n.replace(/_/g, ' ')).toLowerCase());
    const list = named.length > 1 ? `${named.slice(0, -1).join(', ')} or ${named.at(-1)}` : named[0] ?? 'more';
    return `${name.charAt(0).toUpperCase()}${name.slice(1)}: it wants ${list}, and the company has none of it.`;
  }
}
