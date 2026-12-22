import type { CampaignView } from '../campaign-view';
import type { Told } from './narrator';

// Whom the last act spoke to, where the company stayed: the one greeted, or the one a question was put to. What is
// next to ask them is led while they are spoken with (Affordances: the reeve's own topics had stood in the rest while
// she was talked to, cold play 4, CL-49). Read from the act's own speaker (CampaignEvent.speaker, the transition's),
// never parsed back out of its command's words (OR-5201: a regex over talk_to(…)'s arguments, the same on 175 asks).
export class TalkingWith {
  static of(_campaign: CampaignView, told: Told | undefined): { talking?: string } {
    const who = !told || told.moved ? undefined : told.event.speaker;
    return who ? { talking: who } : {};
  }
}
