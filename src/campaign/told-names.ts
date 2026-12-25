import { ActionParts, type Operator } from 'kyr-lang';
import { Interruption, type BrokenBy } from './interruption';
import { CommandResolutions } from './command-resolution';
import type { Campaign } from './campaign';
import { Membership } from './membership';
import { SpellActs } from '../record/spell-act';

// The places a command's telling named, kept with it in the history (CampaignEvent.places): the lead it gave, by the
// entity its words were written with ({region__s1_taproom}), never by finding a name in its words. Its act's words (a
// topic's answer, an act's result) and the rules' it set off. What the company was told is durable (OR-2501), and a
// place told of is a lead the page reads (LeadsOn.told; the telling's contract: a place told of is one the company can
// get to). careful-reader-v3-5, P114-P119, OR-10202: Myriil had named the house where work is heard of, and no row of
// the market led there.
export class ToldNames {
  static act(campaign: Campaign, action: Operator, success: boolean) {
    const { world, playerActor } = campaign, you = Membership.you(campaign);
    if (!success && action.resolve?.name === 'expose' && !action.otherwise) {
      return { response: CommandResolutions.downed(action, world, you), places: [], names: [] };
    }
    const told = ActionParts.account(action, success, world, { dark: Interruption.dark(world, playerActor),
      ...you ? { you } : {} }), cast = SpellActs.told(action, world, you);
    // Opened by a spell, what stands opened says so: its author's words are of a hand at the lock.
    if (cast && success && SpellActs.shown(action)) { return { response: cast, places: [], names: [] }; }
    return cast ? { ...told, response: [cast, told.response].filter(Boolean).join(' ') } : told;
  }
  static response(response: string | undefined, places: string[], interrupted: BrokenBy | undefined,
    deferred: boolean) {
    return { ...response ? { response } : {}, ...interrupted?.quotes ? { quotes: interrupted.quotes } : {},
      ...interrupted ? { cut: true as const } : {},
      ...response && places.length && !(deferred && interrupted) ? { places } : {} };
  }
}
