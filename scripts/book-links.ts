#!/usr/bin/env bun
// The books' link census (the owner, 24 December: "Almost anything that _can_ be a wikilink should be"; OR-9992).
// Reads every place of the encyclopedia as its pages read it (a chapter's lede, a section's head, an entry's account,
// rules, parts and facts, a table's cells) for the names of its entries (EncyclopediaLinks), and counts, chapter by
// chapter, the places that name an entry and do not link to it: each place and entry once. The books link what they
// can as they are built; what is left is a name several entries share that nothing settles, for its author to link by
// hand. Each chapter's count is a ratchet that only falls (ratchets.json, book-links.*; test/small/book-links holds
// it).
//   bun scripts/book-links.ts            say it: the counts, and every name left
//   bun scripts/book-links.ts --write    write the counts back to ratchets.json where they fell
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { HandbookPublisher } from '../src/handbook/publish';
import { EncyclopediaLinks, type Left } from '../src/handbook/encyclopedia-links';
import { Ratchets } from './ratchet-ledger';

export class BookLinks {
  static readonly prefix = 'book-links';
  static read(): { counts: Record<string, number>; left: Left[] } {
    const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
    const where = book.where();
    return { counts: EncyclopediaLinks.census(book.chapters, where),
      left: EncyclopediaLinks.left(book.chapters, where) };
  }
}

if (import.meta.main) {
  const { counts, left } = BookLinks.read();
  for (const [id, n] of Object.entries(counts)) { console.log(`${id.padEnd(12)} ${String(n).padStart(5)} left`); }
  for (const l of left) { console.log(`  ${l.chapter} ${l.at}: ${l.name}`); }
  if (process.argv.includes('--write')) { Ratchets.update(Ratchets.falling(BookLinks.prefix, counts)); }
}
