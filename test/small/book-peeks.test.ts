import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaData } from '../../src/handbook/encyclopedia-data';
import { EncyclopediaPeeks } from '../../src/handbook/encyclopedia-peeks';
import { BookPeek } from '../../src/presentation/book-peek';
import { BookPages } from '../../src/creation/book-pages';
import { BookEntries } from '../../src/creation/book-entries';

// A wikilink hovered, or held by touch, shows its entry's head in a small card (the owner, 24 December: "Why not a
// modal hover on wikilinks within the encyclopedia? (This is after all an interaction design element we want in the
// main app flow)"; OR-9990): the head from the engine's entry data (BookPeek), the same in the book apart and in the
// frame, set under the line it is read from, on the paper itself, taking no pointer.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const data = new EncyclopediaData(book).data(), now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
describe('the books\' peeks', () => {
  it('heads an entry by its name, what it is and its first sentence, cut short where it runs long', () => {
    const elf = data.chapters.flatMap(c => c.sections).flatMap(s => s.entries ?? []).find(e => e.id === 'ancestry-elf')!;
    const peek = BookPeek.of(elf);
    expect(peek.title).toBe('Elf');
    expect(peek.line).toMatch(/^[A-Z].*[.!?…]$/);
    expect(BookPeek.first(`${'word '.repeat(50)}end.`)).toMatch(/^(word ){29}word…$/);
  });
  it('gives every page of the book apart the heads its wikilinks name, and its card and script', () => {
    const html = new EncyclopediaHtml(book), peoples = html.chapter(book.chapters.find(c => c.id === 'peoples')!);
    const heads = JSON.parse(/<script type="application\/json" id="peeks">(.*?)<\/script>/.exec(peoples)![1]!) as
      Record<string, [string, string, string]>;
    expect(heads['tongue-quenya']![0]).toBe('Quenya');
    const linked = new Set([...peoples.matchAll(/class="wikilink" href="[^"]*\?entry=([^"]+)"/g)].map(m => m[1]!));
    expect([...linked].filter(id => !heads[id])).toEqual([]);
    expect(peoples).toContain(EncyclopediaPeeks.script.trim().slice(0, 40));
  });
  it('sets the card on the paper, opaque, taking no pointer, never over the line it came from', () => {
    expect(EncyclopediaPeeks.css).toMatch(/\.peek \{[^}]*background: var\(--paper\);[^}]*pointer-events: none;/);
    expect(EncyclopediaPeeks.script).toContain('r.bottom + 8');
    // It hovers, and pushes nothing of the page aside: the contents' links had moved down under it (OR-12939).
    expect(EncyclopediaPeeks.css).toMatch(/\.peek \{ position: fixed;/);
    expect(EncyclopediaPeeks.script).not.toMatch(/\.(prepend|before)\(card\)/);
    expect(EncyclopediaPeeks.script).toContain("pointerType !== 'touch'");
  });
  it('gives each row to an entry a page of the frame names that entry\'s head, from the same data', () => {
    const leaf = BookPages.page(BookEntries.entry('ancestry-elf'), { book: data }, now);
    const quenya = leaf.rows.find(r => r.id === 'see:tongue-quenya')!;
    expect(quenya.say).toBe(BookPeek.said(BookPeek.of(data.chapters.flatMap(c => c.sections)
      .flatMap(s => s.entries ?? []).find(e => e.id === 'tongue-quenya')!)));
  });
});
