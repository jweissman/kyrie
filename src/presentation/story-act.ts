import type { Operator } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { Anew } from './anew';
import { AimAdvances } from './aim-advances';
import { HeldActs, type Herein } from './held-acts';
import { Knowing } from './knowing';
import type { PlayerFrame } from './player-frame';
import { Undertakings } from './undertakings';

// An aim held, as far as what there is to do for it here is read of it.
interface AnAim { id: string; text: string; near?: 'here' | 'told'; followed?: true; who?: string[]; places?: string[] }

// The act a small story waits on, where the company has come to it, or come back (OR-14233): at the place the aim
// names, with what it wants in hand, the row that leads is the act itself ("Say that the mill can pay"), and the aim is
// taken up as it is done, as an act that is its step does (HeldLead, OR-466). Home to the mill from the gates with the
// levy's line written in the long book, a company had been offered "Resolve to see about the mill on the Poolrun Water"
// as it stood in the yard, and the words the miller had waited forty years for were further down.
export class StoryAct {
  // Of the aims about this place or somebody in it, none followed, the first with one act here that is its own.
  static of(frame: PlayerFrame, aims: readonly AnAim[]): { aim: string; lead: string } | undefined {
    if (aims.some(a => a.followed)) { return undefined; }
    for (const { id } of aims.filter(a => a.near === 'here')) {
      const { lead } = this.here(frame, id);
      if (lead) { return { aim: id, lead }; }
    }
    for (const { id } of aims) {
      const asks = this.asks(frame, id);
      if (asks) { return { aim: id, lead: asks }; }
    }
    return undefined;
  }
  // The aims there is a row to take up for: none whose row would bid the company see about the place it stands in, nor
  // one of a story here that has its acts here already, which are the page's own, to be chosen among.
  static others<A extends AnAim>(frame: PlayerFrame, at: Herein, aims: readonly A[]): A[] {
    return aims.filter(a => a.followed || !(HeldActs.herein(at, a)
      || (a.near === 'here' && this.here(frame, a.id).acts > 0) || !!this.asks(frame, a.id)));
  }
  // A town's own job is none of them: it is the town's, and no story staged in it. The rats under the corn-store fought
  // for the salter, who had asked it, had taken his job up, and the company was led on from that to the old ways below
  // for the rest of the day; the innkeeper's row no longer said what there was to ask him (OR-14254).
  // How many acts here would further it, and the one that leads: its next step, where no end of the story is offered
  // beside it; of the ends, which are the player's to choose among (OR-11112), the only one, or the one that has come
  // of what the company did since it last spoke with whoever it is said to (Anew): the answer it went for.
  private static here(frame: PlayerFrame, id: string): { lead?: string; acts: number } {
    const { campaign, rows } = frame, def = Undertakings.held(campaign).find(o => o.id === id);
    if (InstalledBy.of(def) === InstalledBy.country) { return { acts: 0 }; }
    const moving = AimAdvances.of(campaign, rows, def), ends = AimAdvances.endings(campaign, rows, def);
    const steps = rows.filter(r => moving.has(r.choice.id) && !this.goes(r.action));
    const news = Anew.of(frame);
    const come = ends.filter(r => news.get(r.action.speaker ?? '')?.asked.includes(r.choice.id));
    const only = ends.length ? ends.length === 1 && !steps.length : true;
    const lead = come.length === 1 ? come[0] : only ? ends[0] ?? steps[0] : undefined;
    return { ...lead ? { lead: lead.choice.id } : {}, acts: steps.length + ends.length };
  }
  // The talk with whoever an aim leads to, where they have a question to put: they put it as they are spoken to, and no
  // row of its own says so ("Hear what Marian Brook has to ask", OR-14234).
  private static asks({ campaign, rows }: PlayerFrame, id: string): string | undefined {
    const { toward = [] } = Undertakings.held(campaign).find(o => o.id === id) ?? {};
    return rows.find(({ action: { schema, bindings: { person } = {} } }) => schema === 'talk_to' && !!person
      && toward.includes(person) && Knowing.greeted(campaign, person))?.choice.id;
  }
  // Whether it takes the company off somewhere: it is set out on as a way is (HeldWay), and is nothing to do here.
  private static goes({ success }: Operator): boolean {
    return success.some(c => c.kind === 'assert' && c.call.name === 'at' && c.call.args[0] === 'party');
  }
}
