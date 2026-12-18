import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaReading } from '../../src/handbook/encyclopedia-reading';
import { EncyclopediaBooks } from '../../src/handbook/encyclopedia-books';

// The book apart's links all lead somewhere (the owner, 24 December: the encyclopedia's TOC and entry links "seemed
// broken"): every link of every page names a page there is, and every entry it asks for (?entry=) is an entry's
// article or a table's row on that page, which the reading view finds before anything else of the same id (the
// dragons' group and the dragon are both species-dragon: the group, first by the page's order, had been read, and the
// chapter shown from its head with the dragon nowhere in view).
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
  it('heads every anchor it links to (#) on its page', () => {
    const lost = [...pages].flatMap(([f, p]) => [...p.matchAll(/href="([a-z]*\.html)?#([^"]+)"/g)]
      .filter(m => !any.get(m[1] ?? f)?.has(decodeURIComponent(m[2]!))).map(m => `${f} → ${m[1] ?? f}#${m[2]}`));
    expect(lost).toEqual([]);
  });
  it('reads the entry before a group of the same id', () => {
    expect(any.get('creatures.html')!.has('species-dragon')).toBe(true);
    expect(EncyclopediaReading.script)
      .toMatch(/all\.find\(el => el\.matches\('article\.entry'\)\) \|\| all\.find\(el => el\.matches\('tr\.item'\)\)/);
  });
});
