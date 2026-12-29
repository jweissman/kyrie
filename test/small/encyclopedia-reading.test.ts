import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaPeeks } from '../../src/handbook/encyclopedia-peeks';
import { EncyclopediaReading } from '../../src/handbook/encyclopedia-reading';
import { EncyclopediaWords } from '../../src/handbook/encyclopedia-words';
import { EncyclopediaBooks } from '../../src/handbook/encyclopedia-books';

// Every printed index and cross-reference leads to one address, including a species named for a different order.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const html = new EncyclopediaHtml(book);
const pages = new Map<string, string>([...book.chapters.map(c => [`${c.id}.html`, html.chapter(c)] as const),
  ...EncyclopediaBooks.books.map(b => [`${b.id}.html`, html.bookPage(b)] as const), ['index.html', html.landing()] as const]);
const alone = new Map(html.reading.ids.map(id => [EncyclopediaWords.leaf(id), html.entryPage(id)] as const));
const ids = (page: string, kind: RegExp) => new Set([...page.matchAll(/<(\w+) ([^>]*?)id="([^"]+)"/g)]
  .filter(m => kind.test(`${m[1]}.${/class="([^"]*)"/.exec(m[2]!)?.[1] ?? ''}`)).map(m => m[3]!));
describe('the book apart\'s links', () => {
  const read = new Map([...pages].map(([f, p]) => [f, ids(p, /^(article\.item entry|tr\.item)/)]));
  const any = new Map([...pages].map(([f, p]) => [f, ids(p, /./)]));
  it('leads every link to an entry to that entry\'s own page, and to every entry there is one', () => {
    const linked = [...pages, ...alone].flatMap(([f, p]) =>
      [...p.matchAll(/href="([a-z0-9-]+\.html)(?:#[^"]*)?"/g)].map(m => [f, m[1]!] as const));
    expect(linked.filter(([, to]) => !pages.has(to) && !alone.has(to)).map(x => x.join(' → '))).toEqual([]);
    expect([...pages.values()].join('')).not.toContain('?entry=');
    expect([...new Set([...read.values()].flatMap(r => [...r]))].filter(id => !alone.has(`${id}.html`))).toEqual([]);
  });
  // What a press loads (OR-12419): one spell had been read out of its chapter, 1.1 MB and 18,732 elements to show 86.
  it('gives a pressed link the entry alone, never its chapter', () => {
    const over = [...alone].filter(([, p]) => p.length > 24000 || p.match(/<article /g)?.length !== 1 || p.includes('id="book"'));
    expect(over.map(([f, p]) => [f, p.length])).toEqual([]);
    const all = [...alone.values()].map(p => p.length).sort((a, b) => a - b);
    expect(all[all.length >> 1]).toBeLessThan(6000);
    // What the pages share is a file apart, kept by the browser: none carries the book's styles within it.
    const { 'entry.css': styles, 'entry.js': script } = EncyclopediaHtml.entryFiles();
    expect([styles.includes(EncyclopediaHtml.css), script.includes(EncyclopediaPeeks.script)]).toEqual([true, true]);
    expect([...alone.values()].filter(p => !p.includes('href="entry.css"') || !p.includes('src="entry.js"')
      || p.includes('@font-face'))).toEqual([]);
  });
  it('sets an entry among those it stands among, and a weapon beside its like', () => {
    const axe = alone.get('item-battleaxe.html')!;
    expect(axe).toMatch(/<main class="reading"><p><a href="arms\.html#item-battleaxe">Back to /);
    expect(axe).toContain('<article class="entry"><h1>');
    expect(axe).toMatch(/<a href="item-battleaxe\.html" aria-current="page">battleaxe<\/a>/);
    expect(axe.match(/<tr class="(?:compared|item)">/g)).toHaveLength(5);
    expect(axe).toMatch(/rel="next"><small>Next<\/small>/);
    // The dragon, never its order, whose name it bears.
    expect(alone.get('species-dragon.html')).toMatch(/<h1>[^]*?Dragon<\/h1>/);
  });
  it('takes an old address of an entry, of its chapter, to its page', () => {
    expect(pages.get('magic.html')).toContain("if (EncyclopediaReading.taken(asked)) { return; }");
    expect(EncyclopediaReading.asked).toContain('location.replace(EncyclopediaIndex.href(id, find))');
  });
  it('indexes every article and table entry in each volume under its own headword', () => {
    for (const volume of EncyclopediaBooks.books) {
      const page = pages.get(volume.id + '.html')!, printed = page.slice(page.indexOf('<section class="printed-index"'));
      const links = new Set([...printed.matchAll(/<li><a href="([^"]+\.html)"><span>/g)].map(m => m[1]));
      const wanted = volume.chapters.flatMap(c => [...read.get(c + '.html') ?? []].map(id => id + '.html'));
      expect(links).toEqual(new Set(wanted));
    }
  });
  it('heads every anchor it links to (#) on its page', () => {
    const lost = [...pages, ...alone].flatMap(([f, p]) => [...p.matchAll(/href="([a-z]*\.html)?#([^"]+)"/g)]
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
