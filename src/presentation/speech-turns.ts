import { Sentences } from './sentences';
import { Typography } from './typography';

// A run of a line: what is said, between its marks, or the narration around it.
interface Span { quoted: boolean; from: number; to: number }
// What a speaker's turn left to say, owed to the company until it asks them to go on: who said it (with: their id;
// by: the name they are known by), the rest of their words in their turns, and the company's words as it asks for the
// next (said: "You ask Rudd to go on.").
export interface Owed { with: string; by: string; turns: string[]; said: string }
// A speech line put in turns: the first, and the rest, if there is any.
export interface Cut { said: string; rest?: string }

// A speaker's turn is three sentences at most (the owner's play of 28 November, OR-2103: "Rudd tells you way too many
// sentences at once"): the dealer of the old woods had said seven at once. What is left is the company's to ask for
// ("Ask Rudd to go on": the question's row, SpeechOwed), and is said three sentences at a time again. Only what is
// said is counted: the narration between the marks ("says Finnan, and looks at your boots") goes with the turn it
// follows. One rule for every client, said by the engine (Narrator's exchange).
// And direct speech is its own paragraph: a line that tells what the speaker does and then what they say ("Finnan looks
// at your boots before your face. ‘You’re not from here.’") is told as the two, the doing and the words.
export class SpeechTurns {
  static readonly sentences = 3;
  // The first turn of a line of speech, and what it leaves.
  static cut(text: string, room = SpeechTurns.sentences): Cut {
    const { line, src } = this.read(text), spans = this.spans(line);
    if (!spans.some(s => s.quoted)) { return this.plain(src, room); }
    let left = room;
    for (const s of spans.filter(x => x.quoted)) {
      const parts = Sentences.split(src.slice(s.from + 1, s.to).trim());
      if (left === 0) { return this.parted(src, src.slice(0, s.from), src.slice(s.from)); }
      if (parts.length <= left) { left -= parts.length; continue; }
      const [open, close] = [src.charAt(s.from), src.charAt(s.to)];
      return this.parted(src, `${src.slice(0, s.from)}${open}${parts.slice(0, left).join(' ')}${close}`,
        `${open}${parts.slice(left).join(' ')}${src.slice(s.to)}`);
    }
    return { said: text };
  }
  // The line with its marks curled, by which its words are found and told: a line that came part curled (its first
  // sentences set already) is told curled throughout, as the page sets it.
  private static read(text: string): { line: string; src: string } {
    const line = Typography.curl(text);
    return { line, src: line };
  }
  // Every turn of a line of speech, in order.
  static turns(text: string, room = SpeechTurns.sentences): string[] {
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
  // the words; or nothing, where it begins with the words or the narration before them runs into them ("Aldith says,").
  static apart(text: string): { doing: string; words: string } | undefined {
    const { line, src } = this.read(text), first = this.spans(line).find(s => s.quoted);
    const doing = first ? src.slice(0, first.from).trim() : '';
    return first && doing && /[.!?]$/.test(doing) ? { doing, words: src.slice(first.from).trim() } : undefined;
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
  // Words with no marks, cut at their sentences.
  private static plain(line: string, room: number): Cut {
    const parts = Sentences.split(line);
    return parts.length <= room ? { said: line }
      : { said: parts.slice(0, room).join(' '), rest: parts.slice(room).join(' ') };
  }
  private static parted(line: string, said: string, rest: string): Cut {
    const r = rest.trim();
    return r ? { said: said.trim(), rest: r } : { said: line };
  }
}
