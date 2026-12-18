import type { BookEntry } from './books';

// An entry's head, as a wikilink to it shows it when hovered or held by touch (the owner, 24 December: "Why not a modal
// hover on wikilinks within the encyclopedia? (This is after all an interaction design element we want in the main app
// flow)"; OR-9990): its name, what it is, and its first sentence, cut short where it runs long. The one derivation for
// the book apart (EncyclopediaPeeks) and the book in the frame (BookEntries' rows to the entries a page names), read
// from the engine's entry data (BookData), so that a peek says only what the entry's own page says.
export interface Peek { title: string; kind?: string; line?: string }
export class BookPeek {
  static readonly words = 30;
  static of(e: BookEntry): Peek {
    const said = e.text?.[0] ?? e.rules?.[0] ?? e.facts?.slice(0, 2).map(([k, v]) => `${k}: ${v}`).join('; ');
    const line = said ? BookPeek.first(said) : '';
    return { title: e.title, ...e.kind ? { kind: e.kind } : {}, ...line ? { line } : {} };
  }
  // A paragraph's first sentence, cut at a word where it runs past the peek's measure.
  static first(p: string): string {
    const sentence = /^.+?[.!?](?=\s|$)/.exec(p.trim())?.[0] ?? p.trim(), words = sentence.split(/\s+/);
    return words.length > this.words ? `${words.slice(0, this.words).join(' ').replace(/[,;:]$/, '')}…` : sentence;
  }
  // A peek in a line, for a row that names the entry: what it is, then its first sentence.
  static said(p: Peek): string | undefined {
    return [p.kind, p.line].filter(Boolean).join(': ') || undefined;
  }
}
