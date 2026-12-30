import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { HandbookPublisher } from '../src/handbook/publish';
import { EncyclopediaData } from '../src/handbook/encyclopedia-data';
import { BookPages, type BookSources } from '../src/creation/book-pages';
import type { BookEntry, BookSection } from '../src/presentation/books';
import { TrialBook } from '../src/ui/trial-book';
import { Creation } from '../web/engine/creation';

// A navigational read of the books in the frame (OR-8552; the owner, 13 December: "it just feels very broken
// navigationally and ontologically"): from the question of the books, every page the frame's rows lead to, walked
// whole, and from each the way back. No dead end: every page reached has its way back (Escape's), every way back leads
// one step nearer the question, and every member of the book (an entry, a calling, a people, a perk) is reached and
// has a page of its own.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const from: BookSources = { catalog: Creation.catalog(), book: new EncyclopediaData(book).data() };
const now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
const page = (at: string) => BookPages.page(at, from, now, true);
const all = (ss: readonly BookSection[]): BookEntry[] => ss.flatMap(s => [...s.entries ?? [],
  ...all(s.sections ?? [])]);
// Every page the rows reach from the question, by the act each sends, and the way back each names.
const walked = (() => {
  const seen = new Map<string, string | undefined>(), queue = ['books'];
  while (queue.length) {
    const at = queue.shift()!, p = page(at);
    const back = p.rows.find(r => r.id === p.back)?.act;
    seen.set(at, back?.kind === 'book' ? back.at : back?.kind);
    for (const r of p.rows) {
      if (r.act.kind === 'book' && !seen.has(r.act.at) && !queue.includes(r.act.at)) { queue.push(r.act.at); }
    }
  }
  return seen;
})();
describe('a navigational read of the books', () => {
  it('opens the same trial from a reference, a calling and a people in the frame', () => {
    const site = { ...from, book: new EncyclopediaData(book).data(true) };
    for (const [at, entry, level] of [
      ['entry:species-owlbear', 'species:owlbear', 4],
      ['calling:thief', 'class:thief', 5],
      ['peoples:elf', 'ancestry:elf', 5],
    ] as const) {
      const row = BookPages.page(at, site, now, true).rows.find(r => r.id === 'trial');
      expect(row?.act).toEqual({ kind: 'read', href: TrialBook.address(entry, level) });
      expect(page(at).rows.some(r => r.id === 'trial')).toBeFalse();
    }
    // One tried alone is fought by the reader, and never watched (OR-13702).
    const dancer = BookPages.page('entry:trait-sword-dancer', site, now, true).rows.find(r => r.id === 'trial');
    expect([dancer?.label, dancer?.act]).toEqual(['Fight a trial',
      { kind: 'read', href: TrialBook.address('trait:sword_dancer', 5, true) }]);
  });
  it('reaches every member of the book from the question, each on a page of its own', () => {
    const entries = from.book!.chapters.flatMap(c => all(c.sections)).map(e => `entry:${e.id}`);
    const unreached = [...new Set(entries)].filter(at => !walked.has(at));
    expect([walked.size > 2400, unreached.length]).toEqual([true, 0]);
    const members = [...from.catalog!.callings.map(c => `calling:${c.id}`),
      ...from.catalog!.ancestries.map(a => `peoples:${a.id}`), ...from.catalog!.perks.map(p => `perks:${p.id}`)];
    expect(members.filter(at => !walked.has(at) || !page(at).leaf)).toEqual([]);
  });
  it('has no dead end: every page its way back, and every way back leads home to the question', () => {
    expect([...walked].filter(([, back]) => !back).map(([at]) => at)).toEqual([]);
    const home = (at: string): boolean => {
      for (let step = at, n = 0; n < 12; n++) {
        const back = walked.get(step);
        if (step === 'books' || back === 'title') { return true; }
        if (!back || !walked.has(back)) { return false; }
        step = back;
      }
      return false;
    };
    expect([...walked.keys()].filter(at => !home(at))).toEqual([]);
    // Every row has words, and none is a page that pretends: an entry page's leaf, a list's rows.
    expect([...walked.keys()].flatMap(at => page(at).rows.filter(r => !r.label.trim()).map(r => `${at} ${r.id}`)))
      .toEqual([]);
  });
});
