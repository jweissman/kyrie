import { Sentences } from './sentences';
import { Typography } from './typography';
import { SpeechMeasure } from './speech-measure';

// A run of a line: what is said, between its marks, or the narration around it.
interface Span { quoted: boolean; from: number; to: number }
// What a speaker's turn left to say, owed to the company until it asks them to go on: who said it (with: their id;
// by: the name they are known by), the rest of their words in their turns, and the company's words as it asks for the
// next (said: "You ask Rudd to go on.").
// turn: the committed command in the history whose words these are the rest of (OR-2501).
// about: what they were asked about, as the question said it ("about Hob"), where it said so; past: whether something
// else has been asked in the same talk since; then: what they had left to say before that, still to be asked for
// (OR-12162).
export interface Owed { with: string; by: string; turns: string[]; said: string; turn?: number; about?: string;
  past?: true; then?: Owed;
  // What the company calls them, where that is not their name (Masked): the row that asks them to go on says it.
  called?: string }
// A speech line put in turns: the first, and the rest, if there is any.
export interface Cut { said: string; rest?: string }

// A speaker's turn says three things at most, and fills five lines of the talk page at most, whichever comes first
// (OR-2500, the owner's play of 29 November: "Orym told me five different things"; SpeechMeasure says what a thing and
// a line are). It began at three sentences (OR-2103, the owner's play of 28 November: "Rudd tells you way too many
// sentences at once"): the dealer of the old woods had said seven at once, and three sentences still carried five
// things. A turn is cut between sentences, never within one: its first sentence is always said, however much it
// carries (the prose census's run-ons are the remedy for that one: scripts/speech-census.ts). What is left is the
// company's to ask for ("Ask Rudd to go on": the question's row, SpeechOwed), and is said by the same bounds again.
// Nor is a turn an echo alone, or a word: a short question a speech opens on ("‘Willow?’", asked where willow grows;
// "‘Would you?’") goes with the sentence after it, whatever that one carries (OR-12509: the second outings of 27
// December had three answers that were the question back, and the answer to be asked for again).
// Nothing said is lost. Only what is said is counted as things: the narration between the marks ("says Finnan, and
// looks at your boots") goes with the turn it follows, and is counted among its lines. One rule for every client,
// said by the engine (Narrator's exchange).
// And direct speech is its own paragraph: a line that tells what the speaker does and then what they say ("Finnan looks
// at your boots before your face. ‘You’re not from here.’") is told as the two, the doing and the words.
export class SpeechTurns {
  static readonly things = SpeechMeasure.things;
  // The first turn of a line of speech, and what it leaves. room: the things a turn may say.
  static cut(text: string, room = SpeechTurns.things): Cut {
    const { line, src } = this.read(text), spans = this.spans(line);
    if (!spans.some(s => s.quoted)) { return this.plain(src, room); }
    let said = 0, after = 0, count = 0, echo = false;
    for (const s of spans.filter(x => x.quoted)) {
      const parts = Sentences.split(src.slice(s.from + 1, s.to).trim());
      const open = src.charAt(s.from);
      for (let k = 0; k < parts.length; k++) {
        const things = SpeechMeasure.said(parts[k]!);
        const whole = !said || (echo && count === 1);
        if (!whole && SpeechMeasure.over(said + things, this.upto(src, s, parts, k + 1), room)) {
          const at = this.before(src, after, s.from);
          return k === 0 ? this.parted(src, src.slice(0, at), src.slice(at))
            : this.parted(src, this.upto(src, s, parts, k), `${open}${parts.slice(k).join(' ')}${src.slice(s.to)}`);
        }
        echo ||= !count && this.echoes(parts[k]!);
        said += things; count++;
      }
      after = s.to + 1;
    }
    return { said: text };
  }
  // A question short enough to be somebody's own back to them, or a word or two ("‘Father,’ she says.").
  private static echoes(sentence: string): boolean {
    return (sentence.endsWith('?') && SpeechMeasure.drawn(sentence) < 3) || sentence.split(/\s+/).length < 3;
  }
  // Where a turn ends before the words at `from`: there, or, where the narration since the last words is a sentence of
  // its own that introduces them ("Then, quieter:", "He looks at you, and says:"), before that narration, which goes
  // with the words it introduces (a turn had ended on "Then, quieter:", Owain's question owed after it).
  private static before(src: string, after: number, from: number): number {
    const between = src.slice(after, from);
    return after && /^\s*[A-Z]/.test(between) && /[:,—–]\s*$/.test(between) ? after : from;
  }
  // Some of a text's sentences, from one up to another, with the marks of a quotation the cut falls inside set again:
  // "‘Dogs west first. East shuts their gate.’" cut at its first sentence had opened a quotation that never closed
  // (returner-v3-1, P213: OR-12392).
  static part(text: string, from: number, to = from + 1): string {
    const parts = Sentences.split(text);
    if (from <= 0 && to >= parts.length) { return text; }
    const kept = parts.slice(Math.max(0, from), to).join(' '), start = text.indexOf(parts[Math.max(0, from)] ?? '');
    const end = start + kept.length, said = this.spans(text).filter(s => s.quoted);
    const opens = said.find(s => s.from < start && s.to >= start), shuts = said.find(s => s.from < end && s.to >= end);
    return `${opens ? text.charAt(opens.from) : ''}${kept}${shuts ? text.charAt(shuts.to) : ''}`;
  }
  // A line up to the first k sentences of one of its speeches, as a turn ending there would be drawn.
  private static upto(src: string, s: Span, parts: string[], k: number): string {
    return k === parts.length ? src.slice(0, s.to + 1)
      : `${src.slice(0, s.from)}${src.charAt(s.from)}${parts.slice(0, k).join(' ')}${src.charAt(s.to)}`;
  }
  // The line with its marks curled, by which its words are found and told: a line that came part curled (its first
  // sentences set already) is told curled throughout, as the page sets it.
  private static read(text: string): { line: string; src: string } {
    const line = Typography.curl(text);
    return { line, src: line };
  }
  // Every turn of a line of speech, in order.
  static turns(text: string, room = SpeechTurns.things): string[] {
    const out: string[] = [];
    for (let rest: string | undefined = text; rest;) {
      const c = this.cut(rest, room);
      out.push(c.said);
      rest = c.rest;
    }
    return out;
  }
  // How many sentences a line says (its quoted words), or, unmarked, how many it has.
  static spoken(text: string): number {
    const line = Typography.curl(text), quoted = this.spans(line).filter(s => s.quoted);
    return quoted.length ? quoted.reduce((n, s) => n + Sentences.split(line.slice(s.from + 1, s.to).trim()).length, 0)
      : Sentences.split(line).length;
  }
  // A line that tells what someone does, then what they say: the doing (whole sentences before the first mark), and
  // the words. An unfinished introduction ("Aldith says,") stays with the quotation. Whole sentences
  // before that introduction still stand alone, so a gesture cannot crowd the answer off the page.
  static apart(text: string): { doing: string; words: string } | undefined {
    const { line, src } = this.read(text), first = this.spans(line).find(s => s.quoted);
    if (!first || !first.from) { return undefined; }
    const before = src.slice(0, first.from).trimEnd();
    const intro = /[.!?]$/.test(before) ? '' : Sentences.split(before).at(-1) ?? '';
    const at = before.length - intro.length, doing = before.slice(0, at).trim();
    return doing ? { doing, words: src.slice(at).trim() } : undefined;
  }
  // The words that are said and the narration around them, by their marks. A closing mark is not an apostrophe
  // within a word (didn’t); where it could be either (the burners’ fire, ‘Go away’ says Tam), the one after a stop
  // or before one is taken, else the first, where a new speech opens before any other comes.
  static spans(line: string): Span[] {
    const out: Span[] = [];
    let at = 0;
    for (let i = 0; i < line.length; i++) {
      const ch = line.charAt(i);
      if ((ch !== '‘' && ch !== '“') || (i > 0 && !/[\s([{—–]/.test(line.charAt(i - 1)))) { continue; }
      const to = this.closing(line, i + 1, ch === '‘' ? '’' : '”');
      if (to < 0) { break; }
      if (i > at) { out.push({ quoted: false, from: at, to: i }); }
      out.push({ quoted: true, from: i, to });
      at = to + 1; i = to;
    }
    if (at < line.length) { out.push({ quoted: false, from: at, to: line.length }); }
    return out;
  }
  private static closing(line: string, from: number, close: string): number {
    let maybe = -1;
    for (let j = from; j < line.length; j++) {
      const ch = line.charAt(j), before = line.charAt(j - 1), after = line.charAt(j + 1);
      if ((ch === '‘' || ch === '“') && /\s/.test(before) && maybe >= 0) { return maybe; }
      if (ch !== close || (/\p{L}/u.test(before) && /\p{L}/u.test(after))) { continue; }
      if (close === '”' || /[.,!?;:…—–-]/.test(before) || !after || /[.,!?;:—–)]/.test(after)) { return j; }
      if (maybe < 0) { maybe = j; }
    }
    return maybe;
  }
  // Words with no marks, cut between their sentences by the same bounds.
  private static plain(line: string, room: number): Cut {
    const parts = Sentences.split(line);
    let said = 0;
    for (let k = 0; k < parts.length; k++) {
      const things = SpeechMeasure.said(parts[k]!);
      if (said && SpeechMeasure.over(said + things, parts.slice(0, k + 1).join(' '), room)) {
        return { said: parts.slice(0, k).join(' '), rest: parts.slice(k).join(' ') };
      }
      said += things;
    }
    return { said: line };
  }
  // How many things a line says (its quoted words), or, unmarked, its sentences say.
  static said(text: string): number {
    const line = Typography.curl(text), quoted = this.spans(line).filter(s => s.quoted);
    const parts = quoted.length ? quoted.flatMap(s => Sentences.split(line.slice(s.from + 1, s.to).trim()))
      : Sentences.split(line);
    return parts.reduce((n, p) => n + SpeechMeasure.said(p), 0);
  }
  // Whether a turn is past the bounds: more than three things said, or more than five lines drawn up to its last
  // words said (the narration after them goes with the turn, as it is cut).
  static over(turn: string): boolean {
    const line = Typography.curl(turn), quoted = this.spans(line).filter(s => s.quoted), last = quoted.at(-1);
    const parts = quoted.flatMap(s => Sentences.split(line.slice(s.from + 1, s.to).trim()));
    if (parts.length === 2 && this.echoes(parts[0]!)) { return false; }
    return SpeechMeasure.over(this.said(turn), last ? line.slice(0, last.to + 1) : line);
  }
  // Cut between the two halves of a sentence somebody says ("‘For seven and a bear,’ says Eamon, ‘and the bear eats for
  // three.’"), each half is a sentence of its own: the first had ended on "says Eamon," (OR-10826).
  private static parted(line: string, said: string, rest: string): Cut {
    const s = said.trim(), r = rest.trim();
    if (!r) { return { said: line }; }
    return s.endsWith(',') ? { said: `${s.slice(0, -1)}.`, rest: r.slice(0, 1) + r.charAt(1).toUpperCase() + r.slice(2) }
      : { said: s, rest: r };
  }
}
