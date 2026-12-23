import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import type { Setting } from '../../../src/creation/protocol';
import { CreationCards, type Book } from '../../../web/reader/creation/creation-cards';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import { Canon } from '../../../src/canon/canon';
import { CreationEntries } from '../../../src/creation/creation-entries';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The ancestry is chosen beside its cards (the owner,
// 27 November: "If anything is a card, it's this, even if we use the card very sparingly, and the cards would be an
// instrument that doubled what the menu can already do: the menu would still be there"; "those flip to pages in the
// 'book' where you can read the information about the species. Which should be styled like a real encyclopedia page";
// OR-1801): the engine hints cards for the ancestry and nothing else; the cards are its rows, one to each, and a press
// opens a card's page, chooses nothing; the page is the encyclopedia's entry, under its running head, with the menu's
// own row for it at its foot and the way back to the cards.
// Then (the owner's play, 28 November): a page says first what the people gives in play, every fact from the rules the
// game plays by, and its people's life beside it (OR-1973: "we seem to have lost all the critical actual-information
// and replaced it with demographics"); it turns to the next and the last while open (OR-1974); a press on a card opens
// it, and the choice is taken by a hold, at its foot by the engine's words (OR-1975).
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'cards', names)] };
const shut: Book = { reading: false, open: () => undefined, back: () => undefined, page: () => undefined };
const step = () => new CreationFlow(setting, Creation.catalog()).steps().find(x => x.id === 'you')!;
const beside = (book: Book, lit: string) => { const s = step();
  return renderToStaticMarkup(createElement(CreationCards.Beside, { step: s, offer: ComposedOptions.of(s), lit, book,
    look: () => undefined, choose: () => undefined })); };

describe('Character › Ancestries as cards beside the menu, each a page of the book', () => {
  it('hints cards for the ancestry alone, one card to each of its rows, none of them a choice', () => {
    const steps = new CreationFlow(setting, Creation.catalog()).steps();
    expect(steps.filter(x => x.present === 'cards').map(x => x.id)).toEqual(['you']);
    const cards = beside(shut, 'elf');
    expect([...cards.matchAll(/data-card="(\w+)"/g)].map(m => m[1])).toEqual(step().cards.map(c => c.id));
    expect(cards).not.toContain('data-option');
    expect(cards).toMatch(/data-card="elf" data-considered="true"/);
    // Each card read at a press and taken at a hold, as the engine says (CreationStep.press).
    expect([...cards.matchAll(/data-press="hold"/g)].length).toBe(step().cards.length);
    // Nor named as its row is: a card is its page to a reader and a driver, the row the choice (OR-7996).
    expect([...cards.matchAll(/data-card="[^>]*aria-label="([^"]*)"/g)].map(m => m[1]))
      .toEqual(step().cards.map(c => `${c.name}: open its page`));
  });
  it('opens to the encyclopedia\'s page and the way back to the cards, taking nothing itself', () => {
    const page = beside({ ...shut, reading: true }, 'elf');
    expect(page).toContain('<span>The Imbarion</span><span>Ancestries</span>');
    expect(page).toMatch(/<h2 class="book-title">Elf<\/h2>/);
    expect(page).toMatch(/<p class="book-lede">Elves of the frontier woods/);
    // One continuous account, never under heads (OR-8552); what more its records tell after it, each under its own
    // head (OR-9721).
    expect(page).toMatch(/<p class="book-para">Elves are few, and fewer in the open country\. Pale or nut-brown/);
    const heads = [...page.matchAll(/<b class="run-in">([^<]+)\. <\/b>/g)].map(m => m[1]);
    expect(heads).toEqual(['Neighbours', 'As the towns tell it']);
    expect(page.indexOf('run-in')).toBeGreaterThan(page.indexOf('Humans think them proud'));
    expect(page).toMatch(/<dt>Ages<\/dt><dd>Grown at a hundred/);
    expect(page).toMatch(/<h4>Born with<\/h4>.*Keen Senses/);
    // It takes nothing of its own: no row of the four's look at its foot (OR-8367); the four beside it take it, by a
    // hold or a second press (ReadTwice).
    expect(page).not.toContain('data-action="take"');
    // The way back to the cards a leaf of the book beside the pages either side, never a row of the four (OR-8367).
    expect(page).not.toContain('data-option');
    expect(page).not.toContain('choice-row');
    expect(page).toContain('class="book-leaf book-out" data-control="book-page"');
  });
  it('says first, on every people\'s page, what it gives in play, read from the rules, and its people after', () => {
    for (const card of step().cards) {
      const page = beside({ ...shut, reading: true }, card.id), people = Canon.ancestries[card.id]!;
      const gives = page.indexOf('data-region="gives"'), life = page.indexOf('aria-label="The people"');
      expect([card.id, gives > 0 && gives < life, page.indexOf('<dt>Build</dt>') > life]).toEqual([card.id, true, true]);
      // The six qualities as the rules add them, each gift by birth by its name, and the callings open to it.
      const scores = CreationEntries.scores(people.attributes as Record<string, number>).map(([, v]) =>
        v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '—');
      expect([...page.matchAll(/<td>([^<]+)<\/td>/g)].map(m => m[1])).toEqual(scores);
      for (const t of people.traits ?? []) { expect(page).toContain(`data-gift="${t}"><b>${Canon.traits[t]!.name}.</b>`); }
      expect(page).toMatch(/<dt>Callings<\/dt><dd>[A-Z]/);
    }
  });
  it('turns to the next and the last people while open, round again at the ends', () => {
    const ids = step().cards.map(c => c.id), page = beside({ ...shut, reading: true }, ids[0]!);
    const leaves = [...page.matchAll(/data-control="book-page" data-leaf="(\w+)"/g)].map(m => m[1]);
    expect(leaves).toEqual([ids.at(-1), ids[1]]);
  });
});
