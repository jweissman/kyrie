import type { Choice } from './choice-list';
import type { ExchangeLine } from './narrator';
import { SpeechTurns, type Owed } from './speech-turns';
import { Words } from './words';

// What a speaker has yet to say, and how the company asks for it (OR-2103; see SpeechTurns): the exchange tells a
// speaker's first turn, three sentences at most, and owes the rest; the question asked from the focus, at the place or
// in their talk, offers asking them to go on (focus:on, the session's own command, no time), which says their next
// turn and owes what is left, until they have said it all. Every client draws the row the question gives it.
// The narrator already substitutes an informant's words for the report of asking. Other deeds stay in the
// exchange, even when the author describes them with a verb like "answers".
export class SpeechOwed {
  static readonly id = 'speech:on';
  static readonly command = 'focus:on';
  // The row that asks them to go on: a word said to them, like any other.
  static row(owed: Owed): Choice {
    return { id: this.id, label: this.label(owed), tone: 'person', command: this.command };
  }
  // The rows it puts in the talk of the one who owes it: of the last question, over the page; of one before it, in the
  // page's own order.
  static rows(owed: Owed | undefined, who: string): { on?: Choice; past: Choice[] } {
    if (owed?.with !== who) { return { past: [] }; }
    return owed.past ? { past: [this.row(owed)] } : { on: this.row(owed), past: [] };
  }
  // Once something else has been asked, it says what they are to go on about ("Ask Alarion to go on about Hob").
  private static label({ by: name, called: by = name, past, about }: Pick<Owed, 'by' | 'called' | 'past' | 'about'>): string {
    return past ? about ? `Ask ${by} to go on ${about}` : `Ask ${by} to finish what was said before` : `Ask ${by} to go on`;
  }
  // What a question asks about, as it says it.
  static about(asked: string): string | undefined { return / (about [^·—?]+)/.exec(asked)?.[1]?.trim(); }
  // What they had left to say, once something else has been asked of them in the same talk (OR-12162: a reader who
  // asked Alarion a second question lost the rest of what he had to say of Hob, and spent an evening looking for it);
  // and with what they now have left to say on top of it, where it is not the same told again.
  static past(owed: Owed): Owed {
    return { ...owed, past: true, said: Words.echo(this.label({ ...owed, past: true })) };
  }
  static over(owed: Owed, before?: Owed): Owed {
    const again = before && before.turns.join('\n') === owed.turns.join('\n') ? before.then : before;
    return again ? { ...owed, then: again } : owed;
  }
  // What is left once a turn of it is said: the rest of it, as what was last said; else what was left before it.
  static rest(owed: Owed, turns: string[]): Owed | undefined {
    const now = { ...owed, turns };
    delete now.past;
    now.said = Words.echo(this.label(now));
    return turns.length ? now : owed.then;
  }
  // The exchange's lines as told: each speech its own paragraph, each speaker's turn three sentences, and what is
  // owed. who: the one spoken with, where it is known, whose words are the lines by them (ExchangeLine.by); a fight's
  // words (its barks) are its own page's.
  static told(lines: ExchangeLine[], who?: { id: string; name: string; called?: string }, fight = false):
    { lines: ExchangeLine[]; owed?: Owed } {
    if (fight) { return { lines }; }
    // Only in a word with someone: a telling come with arriving somewhere keeps its paragraphs as written.
    if (!who) { return { lines }; }
    const told = lines.flatMap(l => this.parted(l));
    const out: ExchangeLine[] = [], rest: string[] = [];
    for (const [i, l] of told.entries()) {
      // Only what the one spoken with said is theirs to go on with: another's words come in the same telling (a
      // greeting on arriving) are said whole.
      if (l.kind !== 'speech' || l.by !== who.name) { out.push(l); continue; }
      // Their words after what they did are latched as their own line (OR-2501), never queued behind another's rest,
      // nor holding a later line of theirs behind their own: cut in turns only where nothing of theirs is owed and
      // nothing of theirs follows (the dealer's own question after her greeting had been owed while its answers were
      // offered); else said whole, as they were.
      // Nor is a question they put ever owed, or what they said before it, whose rest nothing would offer while the
      // question stands (OR-10820).
      const after = told.slice(i + 1).filter(x => x.kind === 'speech' && x.by === who.name);
      if (l.asks || after.some(x => x.asks) || (!lines.includes(l) && (rest.length || after.length))) {
        out.push(l); continue;
      }
      if (rest.length) { rest.push(l.text); continue; }
      const cut = SpeechTurns.cut(l.text);
      out.push(cut.rest ? { ...l, text: cut.said } : l);
      if (cut.rest) { rest.push(cut.rest); }
    }
    if (!rest.length) { return { lines: out }; }
    const by = { by: who.name, ...who.called && { called: who.called } };
    return { lines: out, owed: { with: who.id, ...by, turns: SpeechTurns.turns(rest.join(' ')),
      said: Words.echo(this.label(by)) } };
  }
  // Split a declared speech into paragraphs without inferring a speaker from the deed before it.
  private static parted(l: ExchangeLine): ExchangeLine[] {
    if (l.kind !== 'speech') { return [l]; }
    const apart = SpeechTurns.apart(l.text);
    if (!apart) { return [l]; }
    const doing = { ...l };
    delete doing.by;
    return [{ ...doing, kind: 'telling', text: apart.doing }, { ...l, text: apart.words }];
  }
}
