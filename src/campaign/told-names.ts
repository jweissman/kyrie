import { EntityIndex } from 'kyr-lang';
import type { Campaign } from './campaign';
import type { CampaignEvent } from './campaign-types';

// The places a command's telling named, kept with it in the history (CampaignEvent.places): the lead it gave, by the
// entity its words were written with ({region__s1_taproom}), never by finding a name in its words. Its act's words (a
// topic's answer, an act's result) and the rules' it set off. What the company was told is durable (OR-2501), and a
// place told of is a lead the page reads (LeadsOn.told; the telling's contract: a place told of is one the company can
// get to). careful-reader-v3-5, P114-P119, OR-10202: Myriil had named the house where work is heard of, and no row of
// the market led there.
export class ToldNames {
  static places(campaign: Campaign, event: CampaignEvent): string[] {
    const op = campaign.operator(event.action), rules = campaign.module.rules ?? [];
    const said = (event.perceptions ?? []).filter(p => p.kind === 'event').map(p => rules.find(r => r.id === p.id)?.say);
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const ids = [op?.report, ...said].flatMap(w => w ? [...w.matchAll(/\{(\w+)\}/g)].map(m => m[1]!) : []);
    return [...new Set(ids.filter(id => byId.get(id)?.type === 'place'))];
  }
  // Kept with the event, where its telling named any.
  static keep(campaign: Campaign, event: CampaignEvent): void {
    const places = this.places(campaign, event);
    if (places.length) { event.places = places; campaign.result?.named(places); }
  }
}
