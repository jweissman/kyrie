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
    return { id: this.id, label: this.label(owed.by), tone: 'person', command: this.command };
  }
  private static label(by: string): string { return `Ask ${by} to go on`; }
  // The exchange's lines as told: each speech its own paragraph, each speaker's turn three sentences, and what is
  // owed. who: the one spoken with, where it is known, whose words are the lines by them (ExchangeLine.by); a fight's
  // words (its barks) are its own page's.
  static told(lines: ExchangeLine[], who?: { id: string; name: string }, fight = false):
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
    const label = this.label(who.name);
    return { lines: out, owed: { with: who.id, by: who.name, turns: SpeechTurns.turns(rest.join(' ')),
      said: Words.echo(label) } };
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
