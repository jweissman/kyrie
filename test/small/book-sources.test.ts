import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaData } from '../../src/handbook/encyclopedia-data';
import { EncyclopediaOrigins } from '../../src/handbook/encyclopedia-origins';
import { BookEntries } from '../../src/creation/book-entries';
import { BookPages } from '../../src/creation/book-pages';
import type { BookEntry, BookSection } from '../../src/presentation/books';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The books' rope-works (OR-9994, the owner, 24 December): every entry of the encyclopedia knows the file and line it
// is read from, carried on the book's model (BookEntry.origin), never in its words; the census of those that do not
// is held by its ratchet (ratchets.json: book-sources.untraced), which only falls. Each origin is the line of the
// record or declaration itself, and an author's page offers the way to it, never anyone else's.
const root = process.cwd();
const book = HandbookPublisher.book(new Handbooks(root, CanonVocabulary.context(), CatalogContext.canon));
const data = new EncyclopediaData(book, new EncyclopediaOrigins(root)).data();
const all = (ss: readonly BookSection[]): BookEntry[] => ss.flatMap(s => [...s.entries ?? [],
  ...all(s.sections ?? [])]);
const entries = data.chapters.flatMap(c => all(c.sections));
const now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
const lines = new Map<string, string[]>();
const line = (file: string, n: number) => {
  if (!lines.has(file)) { lines.set(file, readFileSync(file, 'utf8').split('\n')); }
  return lines.get(file)![n - 1] ?? '';
};
describe('where each entry of the books is read from', () => {
  it('knows the file and line of every entry but a few, and the few only fall', () => {
    const untraced = entries.filter(e => !e.origin).map(e => e.id);
    expect(entries.length).toBeGreaterThan(2000);
    expect(untraced.length).toBeLessThanOrEqual(Ratchets.group('book-sources').untraced!);
    // Every family of entry has its source but the tongues, read from a package outside the checkout.
    const families = new Set(entries.map(e => e.id.split('-')[0]));
    const traced = new Set(entries.filter(e => e.origin).map(e => e.id.split('-')[0]));
    expect([...families].filter(f => !traced.has(f))).toEqual(['tongue']);
  });
  it('points each at the line that defines it, by its key', () => {
    const wrong = entries.filter(e => e.origin).filter(e => {
      const words = e.id.slice(e.id.indexOf('-') + 1).split('-'), at = line(e.origin!.file, e.origin!.line);
      return !words.some(w => w.length > 2 && at.toLowerCase().includes(w));
    }).map(e => `${e.id} ${e.origin!.file}:${e.origin!.line}`);
    expect(wrong).toEqual([]);
    for (const id of ['item-wand-of-true-strike', 'item-ring-of-major-cold-resistance']) {
      expect(entries.find(e => e.id === id)?.origin?.file, id).toBe('data/catalog/implements.json');
    }
    const wolf = entries.find(e => e.id === 'species-wolf')!.origin!;
    expect(line(wolf.file, wolf.line).trim()).toBe('"wolf": {');
  });
  it('knows where a creature\'s abilities are read from, each beside its rule', () => {
    const told = entries.filter(e => e.rulesFrom?.length);
    expect(told.length).toBeGreaterThan(20);
    for (const e of told) { expect(e.rulesFrom!.length).toBe(e.rules!.length); }
  });
  it('offers the way to the line only to an author, by Options', () => {
    const at = BookEntries.entry('species-wolf'), authoring = { root: '/home/someone/kyrie', distro: 'Ubuntu' };
    expect(BookPages.page(at, { book: data }, now).rows.some(r => r.id === 'source')).toBe(false);
    const source = BookPages.page(at, { book: data, authoring }, now).rows.find(r => r.id === 'source');
    expect(source?.act).toEqual({ kind: 'read', href: expect.stringMatching(
      /^vscode:\/\/vscode-remote\/wsl\+Ubuntu\/home\/someone\/kyrie\/data\/catalog\/animals\.json:\d+$/) });
    expect(source?.label).toMatch(/^Source: animals\.json:\d+$/);
  });
});
