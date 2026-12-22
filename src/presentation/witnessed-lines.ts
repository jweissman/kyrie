import type { ActConsequence } from '../campaign/act-consequences';
import type { CampaignEvent } from '../campaign/campaign-types';
import { ToldWitness } from '../campaign/told-witness';
import type { ExchangeLine } from './narrator';

// The lines of an act's telling that tell its covered consequences, each made to carry what it tells (ExchangeLine's
// consequences), as the engine's own lines do (ToldConsequences): by the identity of what the line was made from
// (source: the act's words, a rule's, an observation's, an event of its record), which the consequence names as its
// witness (ToldWitness), never by its words. So a line that is the only word of a change is never held behind an
// arrival's sentences (SceneBudget.arriving), nor cut for room (ToldLines), and the telling's contract holds each
// consequence to a line drawn (test/support/told-contract). What the place come to, the fight's end and the journal
// tell are their own (at, fight:end, note), and what is the log's (experience, mana) is the log's.
type Made = ExchangeLine & { used?: string };
export class WitnessedLines {
  private static readonly own: ReadonlySet<ActConsequence['kind']> = new Set(['moved', 'fight-ended', 'experience', 'mana']);
  static owed(event: Pick<CampaignEvent, 'consequences' | 'prelude'>): ActConsequence[] {
    return [...event.prelude?.consequences ?? [], ...event.consequences ?? []].filter(c => c.handled === 'covered'
      && !this.own.has(c.kind) && !c.witness.startsWith('note:'));
  }
  static of(event: CampaignEvent, lines: readonly Made[]): ExchangeLine[] {
    const owed = this.owed(event);
    // A condition begun by using up a thing (a torch lit) is told by the line that names the thing, where one does.
    const told = lines.map(l => lines.find(o => o !== l && !!l.used && o.names?.includes(l.used)) ?? l);
    return lines.map(l => {
      const mine = owed.filter(c => c.handled === 'covered' && lines.some((o, i) => told[i] === l
        && o.source === ToldWitness.source(c.witness)));
      const out = { ...l, ...mine.length ? { consequences: [...l.consequences ?? [], ...mine] } : {} };
      // An event's identity is for this alone: no client reads it.
      if (out.source?.startsWith('fight:')) { delete out.source; }
      return out;
    });
  }
}
