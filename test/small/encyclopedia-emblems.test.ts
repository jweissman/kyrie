import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import emblems from '../../data/paintings/emblems.json';
import { DrawnEmblems } from '../../src/presentation/drawn-emblems';
import { Emblems } from '../../src/presentation/emblems';
import { EmblemCategories } from '../../src/presentation/emblem-categories';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaMarks } from '../../src/handbook/encyclopedia-marks';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaParts } from '../../src/handbook/encyclopedia-parts';
import { EncyclopediaBooks } from '../../src/handbook/encyclopedia-books';
import { HandbookHtml } from '../../src/handbook/render-html';
import { Folio } from '../../src/handbook/folio';
import type { Section } from '../../src/handbook/model';

// The encyclopedia organised by the owner's emblems
// (doc/design/encyclopedia-architecture.md (archived: docs-prune-2026-12-28); OR-7170, OR-7171,
// OR-7175): the nine sheets cut, each cell an emblem of a category in one registry (the wonders' plates apart);
// the book read by nine parts, the ontology's; its contents every chapter and every heading and group; each section
// and entry named its category; and its creatures' plates printed whole, never faded at an edge.
const web = join(import.meta.dir, '../../web/reader');
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const html = new EncyclopediaHtml(book);
class Walk {
  static all(sections: readonly Section[]): Section[] {
    return sections.flatMap(s => [s, ...Walk.all(s.sections ?? [])]);
  }
}

describe('the owner\'s emblems, cut and registered (OR-7170)', () => {
  const sheets = emblems.drawn.sheets;
  it('cuts every cell of the nine sheets to ink on nothing, each where the registry says', () => {
    expect(sheets.map(s => s.sheet).sort()).toEqual(['classes.png', 'items i.png', 'items ii.png', 'monsters.png',
      'mundane-ii.png', 'mundane.png', 'ontology.png', 'weapons.png', 'wonders.png']);
    for (const s of sheets) {
      expect([s.sheet, s.cells.length, Object.keys(s.words).length]).toEqual([s.sheet, 9, 9]);
      for (const cell of s.cells) {
        const file = join(web, 'paintings', s.path, `${cell}.webp`);
        expect([cell, existsSync(file)]).toEqual([cell, true]);
        const bytes = readFileSync(file), riff = bytes.subarray(0, 4).toString();
        const kind = bytes.subarray(12, 16).toString();
        // An emblem is ink on nothing: a WebP with its alpha (lossy with an ALPH chunk, or lossless).
        const alpha = kind === 'VP8L' || bytes.includes(Buffer.from('ALPH'));
        expect([cell, riff, s.kind === 'plate' || alpha]).toEqual([cell, 'RIFF', true]);
      }
    }
  });
  it('lets no emblem stand for a single thing: every one a category, the wonders plates apart', () => {
    const sets = new Set(['ontology', 'callings', 'orders', 'items', 'weapons', 'mundane']);
    expect(DrawnEmblems.ids().length).toBe(72);
    expect(DrawnEmblems.ids().filter(id => !sets.has(id.split(':')[0]!))).toEqual([]);
    // The nine wonders are each one thing: plates, never an emblem.
    expect(DrawnEmblems.plates().map(p => p.id)).toHaveLength(9);
    expect(DrawnEmblems.ids().filter(id => id.startsWith('wonder:'))).toEqual([]);
    // No emblem's id is an entry's: none names one thing of the book.
    const where = book.where();
    expect(DrawnEmblems.ids().filter(id => where.has(id))).toEqual([]);
    // Each category the book names is one a drawn emblem stands for, or since OR-8505 a line glyph of the same
    // language (a people's, a spell's), and those it names hold several things or a kind.
    const named = Walk.all(book.chapters.flatMap(c => c.sections)).flatMap(s => [s.category,
      ...(s.entries ?? []).map(e => e.category)]).filter((c): c is string => !!c);
    expect([...new Set(named)].filter(c => !DrawnEmblems.of(c) && !Emblems.has(c))).toEqual([]);
  });
  it('names a thing\'s kind by a word of its name, and a creature\'s order by its type', () => {
    expect(['Ring of Thorns', 'Longsword of Flames', 'Darkwood Staff', 'Cloak of Invisibility', 'Ring Mail', 'Fish hook',
      'Belt of Giant Strength'].map(n => EmblemCategories.thing(n))).toEqual(['items:ring', 'weapons:sword',
      'weapons:staff', 'items:cloak', 'items:mail', undefined, 'items:belt']);
    expect(['beast', 'demon', 'undead', 'giant'].map(t => EmblemCategories.order(t))).toEqual(['orders:beast',
      'orders:fiend', 'orders:undead', 'ontology:animal']);
  });
});

describe('the encyclopedia organised by them (OR-7171)', () => {
  // Each book's index on its own page since the book question (OR-8503): the three pages read together.
  const landing = EncyclopediaBooks.books.map(b => html.bookPage(b)).join('\n');
  it('reads the book by nine parts, the ontology\'s, every chapter in one', () => {
    expect(EncyclopediaParts.parts.map(p => p.emblem).sort()).toEqual(emblems.drawn.sheets
      .find(s => s.set === 'ontology')!.cells.map(c => `ontology:${c}`).sort());
    const placed = EncyclopediaParts.parts.flatMap(p => p.chapters);
    expect(book.chapters.map(c => c.id).filter(id => !placed.includes(id))).toEqual([]);
    expect(new Set(placed).size).toBe(placed.length);
  });
  // Three books (OR-7716, OR-7788: a players', a bestiary, a keeper's), every chapter in one, each book read by the
  // parts that hold its chapters: nine or fewer, so a part may appear in more than one book.
  it('reads as three books, every chapter in one, each by the parts that hold its chapters', () => {
    expect(EncyclopediaBooks.books.map(b => b.id)).toEqual(['players', 'bestiary', 'referee']);
    const shelved = EncyclopediaBooks.books.flatMap(b => b.chapters);
    expect(book.chapters.map(c => c.id).filter(id => !shelved.includes(id))).toEqual([]);
    expect(new Set(shelved).size).toBe(shelved.length);
    for (const b of EncyclopediaBooks.books) {
      expect(EncyclopediaBooks.parts(b).length).toBeLessThanOrEqual(9);
      expect(landing).toContain(`<section class="contents book" id="book-${b.id}"`);
    }
  });
  it('opens on a contents that holds every part, chapter, heading and group, each part by its emblem', () => {
    for (const b of EncyclopediaBooks.books) {
      for (const p of EncyclopediaBooks.parts(b)) {
        expect(landing).toContain(`<section class="part" id="${EncyclopediaBooks.anchor(b, p)}"><h3><img class="mark part-mark"`);
      }
    }
    const contents = [...landing.matchAll(/<section class="contents book"[^]*?<\/section><\/div><\/section>/g)]
      .map(m => m[0]).join('\n');
    for (const c of book.chapters) {
      expect([c.id, contents.includes(`href="${c.id}.html" data-chapter="${c.id}"`)]).toEqual([c.id, true]);
      // Every top-level section and each of its groups, unless it is the chapter's own name.
      const heads = c.sections.flatMap(s => [s, ...s.sections ?? []]).filter(s => s.title !== c.title);
      const missing = heads.filter(s => !contents.includes(`href="${c.id}.html#${s.anchor ?? HandbookHtml.anchor(s.id)}"`));
      expect([c.id, missing.map(s => s.id)]).toEqual([c.id, []]);
    }
  });
  it('gives each book and each subject its part\'s emblem, and a chapter\'s contents every group, none dropped', () => {
    const emblem = /<img class="card-emblem" src="marks\/128\/ontology-(\w+)\.webp"/g;
    const books = /<nav class="four books-three"[^]*?<\/nav>/.exec(html.landing())![0];
    expect([...books.matchAll(/<a\b[^>]*data-book=[^]*?<\/a>/g)].map(([card]) =>
      [...card.matchAll(emblem)].map(m => m[1]))).toEqual([['calling'], ['animal'], ['plane']]);
    expect([...books.matchAll(/<img class="frontispiece" src="([^"]+)"/g)].map(m => m[1])).toEqual(
      ['treasure', 'encounter', 'wonder'].map(plate => `../paintings/openings/${plate}.png`));
    const players = /<nav class="four subjects"[^]*?<\/nav>/.exec(html.bookPage(EncyclopediaBooks.books[0]!))![0];
    expect([...players.matchAll(emblem)].map(m => m[1])).toEqual(['calling', 'magic', 'wonder', 'magic', 'perk',
      'life', 'life']);
    const lives = book.chapters.find(c => c.id === 'lives')!, page = html.chapter(lives);
    const toc = /<aside class="toc">[^]*?<\/aside>/.exec(page)![0];
    for (const s of Walk.all(lives.sections).filter(x => lives.sections.includes(x)
      || lives.sections.some(t => t.sections?.includes(x)))) {
      expect([s.id, toc.includes(`href="#${s.anchor ?? HandbookHtml.anchor(s.id)}"`)]).toEqual([s.id, true]);
    }
  });
  it('signs the front door and each book with the encyclopedia name and the game\'s book glyph', () => {
    const title = /<p class="over imprint(?: masthead)?">([^]*?)<\/p>/;
    const front = title.exec(html.landing())?.[1] ?? '';
    expect(front).toContain(Emblems.svg('the_book'));
    expect(front).toContain('The Imbarion');
    for (const book of EncyclopediaBooks.books) {
      expect(title.exec(html.bookPage(book))?.[1]).toBe(`<a href="index.html">${front}</a>`);
    }
  });
  it('heads the creatures\' orders and the wonders\' kinds by their emblems, and an entry\'s kind line by its own', () => {
    const creatures = book.chapters.find(c => c.id === 'creatures')!;
    const orders = Walk.all(creatures.sections).filter(s => s.id.startsWith('species-'));
    expect(orders.find(s => s.id === 'species-beast')!.category).toBe('orders:beast');
    expect(orders.find(s => s.id === 'species-demon')!.category).toBe('orders:fiend');
    const page = html.chapter(creatures);
    expect(page).toContain('<h3><img class="mark" src="marks/128/orders-beast.webp" alt="" title="Beast" '
      + 'data-emblem="orders:beast" loading="lazy">Beasts</h3>');
    expect(page).toMatch(new RegExp('<p class="kind"><a href="creatures\\.html#species-beast"><i class="mark [^>]*'
      + 'data-emblem="orders:beast"></i>Beast</a>'));
    // The things of power are treasure, with the arms, since the owner's browse of 5 December (OR-7782).
    const arms = book.chapters.find(c => c.id === 'arms')!;
    const kinds = arms.sections.find(s => s.id === 'wonders-kept')!.sections!.map(s => s.category);
    expect(kinds).toEqual(expect.arrayContaining(['items:ring', 'items:amulet', 'items:cloak', 'weapons:staff', 'weapons:sword']));
  });
  it('draws the owner\'s drawing where it has room, the line glyph only where none stands for the thing (OR-7175)', () => {
    const peoples = html.chapter(book.chapters.find(c => c.id === 'peoples')!);
    expect(peoples).toContain('<a href="class-warrior.html"><i class="mark m-callings-warrior" ');
    // The mystic, one calling with the monk (the owner, 9 December), has no cell of the sheet: its line glyph.
    expect(peoples).not.toMatch(/<a href="class-(?!mystic)[a-z]+\.html"><svg/);
    // A people has no drawing: its line glyph by its name.
    expect(peoples).toMatch(new RegExp('<h3><a class="entry-name" href="ancestry-human\\.html">'
      + '<svg class="emblem"[^>]*><path[^>]*/></svg>Human</a></h3>'));
  });
  // The marks small (OR-12419): a chapter had sent each at 256 pixels, a megabyte of them, to draw them at 22, and
  // asked for its picture anew at each of some six hundred, under a filter apiece.
  it('sends each mark at the size it is drawn, in the paper\'s ink already, a name\'s as a ground its class gives', async () => {
    const page = html.chapter(book.chapters.find(c => c.id === 'arms')!), css = EncyclopediaHtml.css;
    expect(page).not.toContain('paintings/emblems/');
    expect(page).not.toMatch(/<img class="mark" src="marks\/64\//);
    const named = new Set([...page.matchAll(/<i class="mark m-([a-z-]+)"/g)].map(m => m[1]!));
    expect(named.size).toBeGreaterThan(20);
    expect([...named].filter(n => !css.includes(`.m-${n} { background-image: url(marks/64/${n}.webp); }`))).toEqual([]);
    // Nothing said of every mark takes the picture its class gives away again.
    expect(css).not.toMatch(/\bi(?:, img\))?\.mark[^{}]*\{[^}]*background(?:-image)?:/);
    expect(css).not.toContain('filter: url(');
    expect(page).toMatch(/<details id="chapter-contents" open><script>[^<]*parentElement\.open = false; }<\/script>/);
    const drawn = new Uint8Array(readFileSync(join(web, DrawnEmblems.of('weapons:sword')!.src)));
    for (const size of ['name', 'head'] as const) {
      const made = new Uint8Array(await EncyclopediaMarks.made(drawn, size)), wide = EncyclopediaMarks.pixels[size];
      expect(await new Bun.Image(made).metadata()).toMatchObject({ width: wide, height: wide, format: 'webp' });
      expect([size, made.length < drawn.length / 2]).toEqual([size, true]);
    }
  });
  // Printed in the book's ink since OR-8507 (scripts/ink-plates.py): laid on the paper as it is, no filter or blend.
  it('prints a creature\'s plate whole in the book\'s ink, never masked, filtered or faded at its edge', () => {
    const plates = /\.entry \.painting \{[^}]*\}/.exec(Folio.plates)![0];
    expect(plates).not.toMatch(/mask|gradient|opacity|filter|blend/);
    expect(Folio.plates + EncyclopediaHtml.css).not.toMatch(/\.painting[^{]*\{[^}]*(mask-image|invert)/);
    expect(html.chapter(book.chapters.find(c => c.id === 'creatures')!))
      .toContain('src="../paintings/ink/animals/tyrant.png" alt="" loading="lazy"');
  });
});
