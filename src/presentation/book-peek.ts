import type { BookEntry } from './books';

// An entry's head, as a wikilink to it shows it when hovered or held by touch (the owner, 24 December: "Why not a
// modal hover on wikilinks within the encyclopedia? (This is after all an interaction design element we want in the
// main app flow)"; OR-9990): its name, what it is, its first sentence, and then what it does (the owner, 28 December:
// "lead with the narrative description and _then_ the literal engine effects ... we always need to show the effect"),
// each cut short where it runs long. The one derivation for the book apart (EncyclopediaPeeks) and the book in the
// frame (BookEntries' rows to the entries a page names), read from the engine's entry data (BookData), so that a peek
// says only what the entry's own page says.
export interface Peek { title: string; kind?: string; line?: string; does?: string }
export class BookPeek {
  static readonly words = 30;
  static readonly effects = 45;
  // The facts that are an entry's effect, told with it: a weapon's harm, an armour's class.
  private static readonly telling: ReadonlySet<string> = new Set(['Harm', 'Damage', 'Armour class', 'AC']);
  static of(e: BookEntry): Peek {
    const first = e.seen?.[0] ?? e.text?.[0], line = first ? BookPeek.first(first) : '', does = BookPeek.does(e);
    return { title: e.title, ...e.kind ? { kind: e.kind } : {}, ...line ? { line } : {}, ...does ? { does } : {} };
  }
  // What it does: the facts that say so and its rules; the first of its facts where it has neither.
  private static does(e: BookEntry): string {
    const facts = (e.facts ?? []).filter(([k]) => BookPeek.telling.has(k)), rules = e.rules ?? [];
    const said = facts.length || rules.length ? facts.map(([k, v]) => `${k} ${v}.`)
      : (e.facts ?? []).slice(0, 2).map(([k, v]) => `${k}: ${v}.`);
    return BookPeek.cut([...said, ...rules].join(' '), BookPeek.effects);
  }
  // The entry of an id that tells the most: a thing in a table of its kind is told whole where it has its own account.
  static fuller(a: BookEntry | undefined, b: BookEntry): BookEntry {
    return a && BookPeek.fullness(a) >= BookPeek.fullness(b) ? a : b;
  }
  private static fullness(e: BookEntry): number {
    return (e.seen?.length || e.text?.length ? 2 : 0) + (e.rules?.length ? 1 : 0);
  }
  // A paragraph's first sentence, cut at a word where it runs past the peek's measure.
  static first(p: string): string {
    return BookPeek.cut(/^.+?[.!?](?=\s|$)/.exec(p.trim())?.[0] ?? p.trim(), this.words);
  }
  private static cut(text: string, most: number): string {
    const words = text.split(/\s+/);
    return words.length > most ? `${words.slice(0, most).join(' ').replace(/[.,;:]$/, '')}…` : text;
  }
  // A peek in a line, for a row that names the entry: what it is, its first sentence, then what it does.
  static said(p: Peek): string | undefined {
    return [[p.kind, p.line].filter(Boolean).join(': '), p.does].filter(Boolean).join(' ') || undefined;
  }
}
