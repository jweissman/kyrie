import { ActionParts, type Operator } from 'kyr-lang';
import { Interruption } from './interruption';
import { CommandResolutions } from './command-resolution';
import type { Campaign } from './campaign';
import type { CampaignEvent } from './campaign-types';

// The places a command's telling named, kept with it in the history (CampaignEvent.places): the lead it gave, by the
// entity its words were written with ({region__s1_taproom}), never by finding a name in its words. Its act's words (a
// topic's answer, an act's result) and the rules' it set off. What the company was told is durable (OR-2501), and a
// place told of is a lead the page reads (LeadsOn.told; the telling's contract: a place told of is one the company can
// get to). careful-reader-v3-5, P114-P119, OR-10202: Myriil had named the house where work is heard of, and no row of
// the market led there.
export class ToldNames {
  static act(campaign: Campaign, action: Operator, success: boolean) {
    const { world, playerActor } = campaign;
    if (!success && action.resolve?.name === 'expose' && !action.otherwise) {
      return { response: CommandResolutions.downed(action, world), places: [] };
    }
    return ActionParts.account(action, success, world, Interruption.dark(world, playerActor));
  }
  static response(response: string | undefined, places: string[], interrupted: boolean, deferred: boolean) {
    return { ...response ? { response } : {}, ...interrupted ? { cut: true as const } : {},
      ...response && places.length && !(deferred && interrupted) ? { places } : {} };
  }
  // A rule can name a place through a binding, or say different words on a second hearing.
  // Use the references resolved as the lines were heard, including a direction given by a
  // second voice in a conversation. Stage directions have no speaker.
  static by(event: CampaignEvent, place: string): string | undefined {
    for (const p of event.perceptions ?? []) {
      if (event.unsaid?.includes(p.id)) { continue; }
      const direction = p.directions?.find(d => d.place === place);
      if (direction) { return direction.by; }
    }
    return event.speaker;
  }
  static places(event: CampaignEvent, unsaid = event.unsaid): string[] {
    const places = new Set(event.places);
    for (const p of event.perceptions ?? []) {
      if (unsaid?.includes(p.id)) { continue; }
      for (const d of p.directions ?? []) { places.add(d.place); }
    }
    return [...places];
  }
  // Kept with the event, where its telling named any.
  static keep(campaign: Campaign, event: CampaignEvent, unsaid: string[]): void {
    const places = this.places(event, unsaid);
    if (places.length) { event.places = places; campaign.result?.named(places); }
  }
}
