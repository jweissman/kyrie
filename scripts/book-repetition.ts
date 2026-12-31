#!/usr/bin/env bun
// The books' repetition census (the owner, 24 December: "make a close pass over all encyclopedia pages looking for
// similar cases where we're bloating our prose for no reason (I'd prefer slim/honest than repetitious)"; OR-9872).
// Reads every entry of the encyclopedia as its page reads (its account, its rules and its parts; not its stat line),
// cuts each paragraph into clauses (at a full stop, a semicolon or a colon), and counts, chapter by chapter, the
// clauses of five words or more that three entries or more tell alike: the same explanation said again where a link
// or one telling would do. Each chapter's count is a ratchet that only falls (ratchets.json, book-repetition.*;
// test/small/book-repetition holds it), and the words per page kind are said beside it.
//   bun scripts/book-repetition.ts            say it: words per page kind, the counts, the clauses told most
//   bun scripts/book-repetition.ts --write    write the counts back to ratchets.json where they fell
import '../src/boot/preload';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { HandbookPublisher } from '../src/handbook/publish';
import type { Encyclopedia } from '../src/handbook/encyclopedia';
import { EncyclopediaData } from '../src/handbook/encyclopedia-data';
import type { BookData, BookEntry, BookSection } from '../src/presentation/books';
import { Ratchets } from './ratchet-ledger';

export interface Reading {
  // Each chapter's pages (entries with an account), and the words of their accounts, rules and parts.
  pages: Record<string, { pages: number; words: number }>;
  // Each chapter's clauses told again: for every clause three entries or more tell alike, its entries in the chapter.
  repeated: Record<string, number>;
  // The clauses told most, with how many entries tell each.
  told: [string, number][];
}
export class BookRepetition {
  static readonly prefix = 'book-repetition';
  // A clause this long or longer, told by this many entries or more, is told again.
  static readonly least = 5;
  static readonly often = 3;
  // The book, and its content as the page has it, made once a process: each spec that read it had made it again, half a
  // second of each.
  private static bound?: Encyclopedia;
  private static made?: BookData;
  static book(): Encyclopedia {
    return this.bound ??= HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(),
      CatalogContext.canon));
  }
  static data(): BookData { return this.made ??= new EncyclopediaData(this.book()).data(); }
  static read(data: BookData = this.data()): Reading {
    const pages: Reading['pages'] = {}, by = new Map<string, Set<string>>();
    for (const c of data.chapters) {
      for (const e of this.entries(c.sections)) {
        const said = [...e.seen ?? [], ...e.text ?? [], ...e.rules ?? [], ...(e.parts ?? []).map(([, p]) => p)];
        if (!said.length) { continue; }
        const at = pages[c.id] ??= { pages: 0, words: 0 };
        at.pages++;
        at.words += said.reduce((n, p) => n + this.words(p), 0);
        for (const clause of said.flatMap(p => p.split(/(?<=[.;:])\s+/))) {
          const plain = clause.trim().replace(/[.;:,)]+$/, '');
          if (this.words(plain) >= this.least) { by.set(plain, (by.get(plain) ?? new Set()).add(`${c.id}\u0000${e.id}`)); }
        }
      }
    }
    const repeated: Record<string, number> = Object.fromEntries(Object.keys(pages).map(id => [id, 0]));
    const told: [string, number][] = [];
    for (const [clause, entries] of by) {
      if (entries.size < this.often) { continue; }
      told.push([clause, entries.size]);
      for (const at of entries) { const chapter = at.split('\u0000')[0]!; repeated[chapter] = (repeated[chapter] ?? 0) + 1; }
    }
    return { pages, repeated, told: told.sort((a, b) => b[1] - a[1]) };
  }
  static words(text: string): number { return text.match(/[\p{L}\p{N}'’]+/gu)?.length ?? 0; }
  private static entries(sections: readonly BookSection[]): BookEntry[] {
    return sections.flatMap(s => [...s.entries ?? [], ...this.entries(s.sections ?? [])]);
  }
}

if (import.meta.main) {
  const reading = BookRepetition.read();
  for (const [id, { pages, words }] of Object.entries(reading.pages)) {
    console.log(`${id.padEnd(12)} ${String(pages).padStart(5)} pages ${String(words).padStart(7)} words `
      + `${(words / pages).toFixed(1).padStart(6)} a page ${String(reading.repeated[id] ?? 0).padStart(5)} told again`);
  }
  for (const [clause, n] of reading.told.slice(0, 20)) { console.log(`${String(n).padStart(4)}  ${clause.slice(0, 110)}`); }
  if (process.argv.includes('--write')) {
    Ratchets.update(Ratchets.falling(BookRepetition.prefix, reading.repeated));
  }
}
