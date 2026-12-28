import type { CampaignView } from '../campaign-view';
import type { Observation } from 'kyr-lang';
import type { Screen } from './screen-types';
import type { Told } from './narrator';
import { FictionalTime } from '../time';
import { Narration } from './narration';
import { Spoken } from './spoken';
import { SceneBudget } from './scene-budget';
import { WentBy } from './went-by';
import { Charge } from './charge';

// What a sign taught on a turn spent where the company stands, said with what happened. Seeing is knowing
// (Perceptions.witness), and a sign at a place first seen on such a turn teaches what it shows; but staying, the place
// is not told again (SceneBudget.glanced), so what it taught had been learned unsaid: asking Owain how many head came
// down on the landing made aims of the salt-pans going cold and the sea-gate's notice, neither said (cold play 4,
// CL-45). The sign is said, in its own words, as part of what came of the act.
export class TaughtSigns {
  static of(campaign: CampaignView, screen: Pick<Screen, 'place' | 'aims'>, told: Told | undefined, defs: Map<string, Observation>): string[] {
    // Not in a conversation: what the place shows is not said over what someone is saying (OR-149); it is said once
    // the conversation is over, with the next thing done here (the signs seen while Owain was asked).
    if (!told || told.moved || Spoken.within(campaign.operator(told.event.action))) { return []; }
    const past = campaign.history.slice(0, -1);
    let talk = past.length;
    while (talk > 0 && Spoken.within(campaign.operator(past[talk - 1]!.action))) { talk--; }
    const perceived = [...past.slice(talk).flatMap(e => e.perceptions ?? []), ...told.event.perceptions ?? []];
    const learnt = new Set(perceived.filter(p => p.kind === 'discovery').map(p => p.id));
    if (!learnt.size) { return []; }
    // Nor what stands because of a happening told with it (WentBy).
    const { held } = WentBy.signs({ campaign }, told);
    // A life whose first act is a talk had the place told on the page it was asked from: what its greeting perceived
    // stood there ("two columns of smoke stand on the ridge", told whole again seven pages on: OR-12915), but for what
    // the page kept back for its charge: Iscoed's salter looking up the river, and the reeve's notice, taught what they
    // show and were never told.
    const first = talk ? [] : Charge.told(campaign, screen, past[0]?.perceptions ?? []);
    const before = new Set([...past.slice(0, talk).flatMap(e => e.perceptions ?? []), ...first].map(p => p.id));
    // What the page showed before any act perceived it (a life's first page: the dark's own lines, told over the
    // loading) was read there, and only teaches now: a line that teaches had been read twice (the oubliette's rebuild).
    const witnessed = new Set(past.flatMap(e => (e.perceptions ?? []).map(p => p.id)));
    const shown = new Set(told.feedback.shown ?? []);
    // As it was seen: a sign that teaches is often gone once what it taught is known (the reeve's notice, newer than
    // the others, is unread no more), so its words are the perception's, not the screen's.
    return [...new Map(perceived.filter(o => {
      const def = o.kind === 'observation' ? defs.get(o.id.split('@')[0]!) : undefined;
      return !!def?.teaches && learnt.has(def.teaches) && SceneBudget.bears(def) && def.place === screen.place.id
        && !held.has(o.id) && !before.has(o.id) && !(shown.has(o.text) && !witnessed.has(o.id));
    }).map(o => [o.id, Narration.sentence(FictionalTime.prose(o.text))])).values()];
  }
  // Told after what the act told, each not told already.
  static tell(lines: { text: string; kind: string }[], signs: string[]) {
    const said = new Set(lines.map(l => l.text));
    lines.push(...signs.filter(t => !said.has(t)).map(text => ({ text, kind: 'change' as const })));
  }
}
