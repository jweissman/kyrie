import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../../src/item-catalog';
import { Handbooks } from '../../../src/handbook/handbooks';
import { HandbookPublisher } from '../../../src/handbook/publish';
import { EncyclopediaHtml } from '../../../src/handbook/encyclopedia-html';
import { EncyclopediaData } from '../../../src/handbook/encyclopedia-data';
import { EncyclopediaBooks } from '../../../src/handbook/encyclopedia-books';
import { BookEntries } from '../../../src/creation/book-entries';
import { BookPages } from '../../../src/creation/book-pages';
import { BookPage } from '../../../web/reader/book-page';
import type { Entry, Section } from '../../../src/handbook/model';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The bestiary read as a design instrument (the
// owner, 24 December; asks/2026-12-17-encyclopedia-notes.md). A creature's common spells are links to their entries in
// Magic with how often it casts them, never defined again on its page (OR-9724); its traits stand under "Feats", each
// still a link (OR-9725); and the entrances (a subject's head, a book's page) gather what they hold from the book's own
// entries, in the book apart and in the frame alike (OR-9723).
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const html = new EncyclopediaHtml(book), data = new EncyclopediaData(book).data();
const now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
const all = (ss: readonly Section[]): Entry[] => ss.flatMap(s => [...s.entries ?? [], ...all(s.sections ?? [])]);
const chapter = (id: string) => book.chapters.find(c => c.id === id)!;
const article = (page: string, id: string) => new RegExp(`<article class="item entry[^"]*" id="${id}">[^]*?</article>`)
  .exec(page)![0];

describe('World › The bestiary read as a design instrument', () => {
  it('links a creature\'s spells to Magic with how often it casts them, never defining them again (OR-9724)', () => {
    const magic = all(chapter('magic').sections).filter(e => e.id.startsWith('ability:') && /\bspell\b/.test(e.kind ?? ''));
    const defined = new Set(magic.flatMap(e => e.rules ?? []));
    const creatures = [...all(chapter('creatures').sections), ...all(chapter('peoples').sections)]
      .filter(e => e.id.startsWith('species:'));
    // No rule of a creature's is a spell's definition, and every spell it casts is a link, under its castings a day.
    expect(creatures.filter(e => (e.rules ?? []).some(r => defined.has(r.replace(/^[^:]+:\s*/, '')))).map(e => e.id))
      .toEqual([]);
    const casters = creatures.filter(e => e.rules?.[0]?.startsWith('Spells a day: '));
    expect(casters.length).toBeGreaterThan(10);
    for (const e of casters) {
      expect([e.id, e.rules![0]]).toEqual([e.id, expect.stringMatching(
        /^Spells a day: 2 \+ its level, back after a night's rest, from among \[\[[^\]|]+\|ability:\w+\]\]/)]);
      expect([e.id, e.facts?.some(([k]) => k === 'Spells a day')]).toEqual([e.id, false]);
    }
    const discerner = article(html.chapter(chapter('creatures')), 'species-discerner');
    expect(discerner).toContain('<b class="rule-name">Spells a day.</b>');
    expect(discerner).toContain('<a class="wikilink spell" href="magic.html?entry=ability-charm">Charm Person</a>');
    // What is its own stays told whole: its scream.
    expect(discerner).toContain('<b class="rule-name">Scream.</b> Every enemy is <a class="wikilink" '
      + 'href="conditions.html?entry=condition-fear">frightened</a>');
  });
  it('heads a creature\'s traits "Feats", each still a link, in the book apart and in the frame (OR-9725)', () => {
    const discerner = article(html.chapter(chapter('creatures')), 'species-discerner');
    expect(discerner).toContain('<p class="see"><span class="label">Feats</span> <a href="creatures.html?entry=trait-outsider">');
    expect(discerner).not.toContain('See also');
    const page = BookPages.page(BookEntries.entry('species-discerner'), { book: data }, now, true);
    expect(page.rows.find(r => r.id === 'see:trait-outsider')?.group).toBe('Feats');
    // Not cards: what an entry names is a row of its page.
    expect(page.hints.present).toBeUndefined();
    // Its kin, not its feats, stay under "See also" (the hound's dog).
    const hound = BookPages.page(BookEntries.entry('species-hound'), { book: data }, now, true);
    expect(hound.rows.find(r => r.id === 'see:species-dog')?.group).toBe('See also');
  });
  it('gathers what an entrance holds and invites a reader in, from the book\'s own entries (OR-9723)', () => {
    const creatures = html.chapter(chapter('creatures'));
    const gathering = /<section class="gathering" aria-label="What it holds">[^]*?<\/section>/.exec(creatures)![0];
    const n = all(chapter('creatures').sections).length;
    expect(gathering).toContain(`<dt class="label">Holds</dt><dd>${n} entries in `);
    expect(gathering).toMatch(/<dt class="label">The most<\/dt><dd>Beasts \(\d+\)/);
    expect(gathering).toMatch(/<dt class="label">Met most in<\/dt><dd>[a-z]/);
    expect(gathering.match(/<a class="plate" href="creatures\.html\?entry=species-/g)?.length).toBe(4);
    const bestiary = html.bookPage(EncyclopediaBooks.byId('bestiary')!);
    expect(bestiary).toMatch(/<section class="gathering book-frieze" aria-label="From its pages"><a class="plate"/);
    expect(bestiary).toContain('href="plants.html?entry=plant-');
    // In the frame, the subject's own page leads with the same gathering, and the plate it opens with (OR-10941); a
    // subject with no such plate, with one of its entries'.
    const page = BookPages.page(BookEntries.chapter('creatures'), { book: data }, now, true);
    expect(page.leaf?.entry.facts[0]).toEqual(['Holds', expect.stringMatching(/^\d+ entries in \d+ groups$/)]);
    expect([page.leaf?.opening?.src, page.leaf?.plate]).toEqual(['paintings/openings/encounter.png', undefined]);
    expect(BookPages.page(BookEntries.chapter('plants'), { book: data }, now, true).leaf?.plate)
      .toMatch(/^paintings\/ink\//);
    expect(page.hints.present).toBe('cards');
    const app = { state: { phase: 'book', book: BookEntries.chapter('creatures'), options: now, bookData: data },
      props: { query: new URLSearchParams() }, setState: () => undefined } as unknown as ReaderApp;
    const drawn = renderToStaticMarkup(createElement(BookPage.View, { app }));
    expect(drawn).toContain('data-region="leaf"');
  });
});
