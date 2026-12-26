import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaBooks } from '../../src/handbook/encyclopedia-books';

// Every printed index and cross-reference leads to one address, including a species named for a different order.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const html = new EncyclopediaHtml(book);
const pages = new Map<string, string>([...book.chapters.map(c => [`${c.id}.html`, html.chapter(c)] as const),
  ...EncyclopediaBooks.books.map(b => [`${b.id}.html`, html.bookPage(b)] as const), ['index.html', html.landing()] as const]);
const ids = (page: string, kind: RegExp) => new Set([...page.matchAll(/<(\w+) ([^>]*?)id="([^"]+)"/g)]
  .filter(m => kind.test(`${m[1]}.${/class="([^"]*)"/.exec(m[2]!)?.[1] ?? ''}`)).map(m => m[3]!));
describe('the book apart\'s links', () => {
  const read = new Map([...pages].map(([f, p]) => [f, ids(p, /^(article\.item entry|tr\.item)/)]));
  const any = new Map([...pages].map(([f, p]) => [f, ids(p, /./)]));
  it('asks every entry it links to (?entry=) of a page that reads it as an entry', () => {
    const lost = [...pages].flatMap(([f, p]) => [...p.matchAll(/href="([a-z]*\.html)?\?entry=([^"#&]+)"/g)]
      .filter(m => !read.get(m[1] ?? f)?.has(decodeURIComponent(m[2]!))).map(m => `${f} → ${m[1] ?? f}?entry=${m[2]}`));
    expect(lost).toEqual([]);
  });
  it('indexes every article and table entry in each volume under its own headword', () => {
    for (const volume of EncyclopediaBooks.books) {
      const page = pages.get(volume.id + '.html')!, printed = page.slice(page.indexOf('<section class="printed-index"'));
      const links = new Set([...printed.matchAll(/<li><a href="([^"]+\?entry=[^"]+)"><span>/g)].map(m => m[1]));
      const wanted = volume.chapters.flatMap(c => [...read.get(c + '.html') ?? []].map(id => c + '.html?entry=' + id));
      expect(links).toEqual(new Set(wanted));
    }
  });
  it('heads every anchor it links to (#) on its page', () => {
    const lost = [...pages].flatMap(([f, p]) => [...p.matchAll(/href="([a-z]*\.html)?#([^"]+)"/g)]
      .filter(m => !any.get(m[1] ?? f)?.has(decodeURIComponent(m[2]!))).map(m => `${f} → ${m[1] ?? f}#${m[2]}`));
    expect(lost).toEqual([]);
  });
  it('prints each address once per leaf, including the dragons’ order and the dragon’s own entry', () => {
    for (const page of pages.values()) {
      const printed = [...page.matchAll(/<[\w-]+\s[^<>]*?\bid="([^"]+)"/g)].map(m => m[1]!);
      expect(printed.filter((id, i) => printed.indexOf(id) < i)).toEqual([]);
    }
    expect(any.get('creatures.html')!.has('order-species-dragon')).toBe(true);
    expect(read.get('creatures.html')!.has('species-dragon')).toBe(true);
  });
});
