import { LineIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';
import { RuleWords } from '../narrative/rule-words';
import { FictionalTime } from '../time/fictional-time';
import { CompanySenses } from './company-senses';
import { AskedAbout } from './asked-about';

// One line of what a leg taught: by, what it was made from (ExchangeLine.source).
export interface Lesson { text: string; source: string }
// What a journey's leg taught the company, in the words that taught it (OR-13500). A journey is told by where it ends,
// and a leg passed had told its news only as far as the three sentences left room: the innkeeper of Brookhold called
// the company over on its way to the gate and spoke of a green lamp gone from over a door. The page said none of it,
// the company knew of the lamp from then on, and a hundred presses later was reminded of an aim about it.
// So what is learned on a leg is told where the journey ends, whatever the room: the words said there that teach, and
// what is seen there that a place come to tells whatever the room (AskedAbout.bears). Only what the leg newly taught.
export class TaughtInPassing {
  static of(campaign: CampaignView, event: Pick<CampaignEvent, 'perceptions' | 'unsaid'>): Lesson[] {
    const seen = event.perceptions ?? [], learned = new Set(seen.filter(p => p.kind === 'discovery').map(p => p.id));
    if (!learned.size) { return []; }
    const rules = LineIndex.of(campaign.module.rules), noting = RuleWords.noting(campaign.module);
    const defs = CompanySenses.observations(campaign), held = new Set(event.unsaid ?? []), out: Lesson[] = [];
    for (const p of seen.filter(x => x.kind !== 'discovery' && !held.has(x.id))) {
      const id = p.id.split('@')[0]!, rule = p.kind === 'event' ? rules.get(id) : undefined;
      const def = rule ? undefined : defs.get(id);
      const said = rule && !noting.has(id) ? rule : def?.teaches && AskedAbout.bears(campaign, def) ? def : undefined;
      const fact = said?.teaches;
      if (!fact || !learned.delete(fact)) { continue; }
      out.push({ text: FictionalTime.prose(p.text), source: `${rule ? 'rule' : 'observation'}:${id}` });
    }
    return out;
  }
}
