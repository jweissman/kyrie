import type { Choice } from '../ui/choice-list';
import type { ExchangeLine } from './narrator';
import { SpeechTurns, type Owed } from './speech-turns';
import { Words } from './words';

// What a speaker has yet to say, and how the company asks for it (OR-2103; see SpeechTurns): the exchange tells a
// speaker's first turn, three sentences at most, and owes the rest; the question asked from the focus, at the place or
// in their talk, offers asking them to go on (focus:on, the session's own command, no time), which says their next
// turn and owes what is left, until they have said it all. Every client draws the row the question gives it.
// In a conversation, the narration is of what the speaker does, never what they said again in other words: a line
// that tells a doing and then the words is told as the two (SpeechTurns.apart), and one that only reports what was
// said ("Finnan tells you of the old woods") is not told over their own words.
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
    const parted = lines.flatMap(l => this.parted(l, who.name));
    const words = parted.some(l => l.kind === 'speech');
    const told = parted.filter(l => !(words && l.kind === 'telling' && this.reported(l.text, who.name)));
    const out: ExchangeLine[] = [], rest: string[] = [];
    for (const [i, l] of told.entries()) {
      // Only what the one spoken with said is theirs to go on with: another's words come in the same telling (a
      // greeting on arriving) are said whole.
      if (l.kind !== 'speech' || l.by !== who.name) { out.push(l); continue; }
      // Their words after what they did are latched as their own line (OR-2501), never queued behind another's rest,
      // nor holding a later line of theirs behind their own: cut in turns only where nothing of theirs is owed and
      // nothing of theirs follows (the dealer's own question after her greeting had been owed while its answers were
      // offered); else said whole, as they were.
      if (lines.includes(l) === false && (rest.length || told.slice(i + 1).some(x => x.kind === 'speech'
        && x.by === who.name))) { out.push(l); continue; }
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
  // What the narration says someone did, apart from what they then said. The words after a doing that names the one
  // spoken with are theirs ("Aster puts the woundwort down. ‘My father was the last of the burners …’": seven
  // sentences had been said at once, whose by no one, OR-2501); after anyone else's doing, theirs whose the telling
  // says, else no one's, and said whole.
  private static parted(l: ExchangeLine, who: string): ExchangeLine[] {
    if (l.kind !== 'telling' && l.kind !== 'event') { return [l]; }
    const apart = SpeechTurns.apart(l.text), by = l.by ?? (apart?.doing.startsWith(`${who} `) ? who : undefined);
    return apart ? [{ ...l, text: apart.doing }, { kind: 'speech', text: apart.words, ...by ? { by } : {} }]
      : [l];
  }
  // Narration of the speaker that only reports what they said, with no words of its own.
  private static reported(text: string, by: string): boolean {
    return text.startsWith(by) && !/[‘“'"]/.test(text) && /^\S+(?: \S+)? (?:tells|says|answers|replies|explains)\b/
      .test(text);
  }
}
