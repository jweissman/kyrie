import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { CreationCards } from '../../../web/reader/creation/creation-cards';
import { Canon } from '../../../src/canon/canon';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../../src/item-catalog';
import { Handbooks } from '../../../src/handbook/handbooks';
import { Encyclopedia } from '../../../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../../../src/handbook/encyclopedia-html';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each calling's page, a page deep (the
// owner, 29 November: "the encyclopedia entry for the class … should be deeper; it should resemble an SRD statbox and
// definition, which would easily be a page of content. It doesn't need to recap common abilities. We should write
// sociological commentary for the professions"; OR-2513). Every calling offered has its page, the same in creation's
// book (read from its figure) and in the encyclopedia's Callings chapter: its statbox from the catalog as the engine
// plays it (its six, its hit die, the quality it leans on, its saves, armour, weapons, what it carries and its coin),
// its levels from the first to the fifth (the mystic's three, as far as it is built), its definition, its place among
// folk under four heads, and its ways where it has them. What every calling has alike is not said on each.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'pages', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, unasked: ['before', 'trade'] } };
const heads = ['Who becomes one', 'How they are seen', 'Where they gather', 'What they are paid'];
const lines = ['Hit die', 'Leans on', 'Saves', 'Armour', 'Weapons', 'Carries', 'Coin'];
const step = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'pages' }); return e; };

describe('Character › Each calling\'s page, a page deep', () => {
  const cards = step().state().steps.find(s => s.id === 'calling')!.cards;
  it('gives every calling offered its statbox, levels, definition, place among folk and ways', () => {
    expect(cards.map(c => c.id).sort()).toEqual([...making.callings].sort());
    for (const card of cards) {
      const entry = card.entry!, c = Canon.classes[card.id]!;
      expect([card.id, entry.book]).toEqual([card.id, 'Callings']);
      expect([card.id, entry.statbox!.map(([k]) => k).filter(k => lines.includes(k))]).toEqual([card.id, lines]);
      expect(entry.statbox!.find(([k]) => k === 'Hit die')![1]).toBe(`d${c.hitDie}`);
      expect(entry.scores!.map(([k]) => k)).toEqual(['Str', 'Dex', 'Con', 'Int', 'Wis', 'Cha']);
      // To the tenth level (the owner, 29 November), or as far as it is built (the mystic's three, OR-2440).
      const top = card.id === 'mystic' ? 3 : 10;
      const levels = Array.from({ length: top }, (_, i) => i + 1);
      expect([card.id, entry.levels!.map(l => l.level)]).toEqual([card.id, levels]);
      expect(entry.levels![0]!.gains[0]).toMatch(/^Begins knowing /);
      // Its definition, then its place among folk, each under its head; each paragraph short.
      expect(entry.text![0]).toEqual({ text: c.defined! });
      expect([card.id, entry.text!.slice(1).map(p => p.heading)]).toEqual([card.id, heads]);
      for (const p of entry.text!) {
        expect([card.id, p.text.split(/\s+/).length <= 70]).toEqual([card.id, true]);
        expect(p.text).not.toMatch(/\b(someone|something)\b/i);
      }
      expect([card.id, entry.ways!.map(w => w.id)]).toEqual([card.id, c.specializations ?? []]);
      // Nothing every calling has alike: Defend is said nowhere on it.
      expect(JSON.stringify([entry.statbox, entry.levels])).not.toMatch(/Defend/);
    }
  });
  it('opens in creation\'s book as its page, read from its figure: statbox, levels, account and ways', () => {
    for (const card of cards) {
      const html = renderToStaticMarkup(createElement(CreationCards.Book, { card, section: 'Callings', choose: null,
        back: () => undefined, before: card, after: card, page: () => undefined, out: 'All the callings' }));
      expect(html).toContain('data-region="statbox"');
      expect((html.match(/<tr data-level="\d+"/g) ?? []).length).toBe(card.entry!.levels!.length);
      for (const h of heads) { expect(html).toContain(`<b class="run-in">${h}. </b>`); }
      expect(html.includes('data-region="ways"')).toBe((card.entry!.ways ?? []).length > 0);
      expect(html).toContain('All the callings');
    }
  });
  it('is the Callings chapter of the encyclopedia, each a page: its statbox, its levels, its account', () => {
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const page = new EncyclopediaHtml(book).chapter(book.chapters.find(c => c.id === 'callings')!);
    expect(page).toContain('<div class="entries pages">');
    for (const id of making.callings) {
      const article = new RegExp(`<article class="item entry calling-page" id="class-${id}">[^]*?</article>`).exec(page)![0];
      expect(article).toContain('<div class="statblock">');
      expect(article).toContain('<table class="levels">');
      for (const line of lines) { expect([id, article.includes(`<b>${line}.</b>`)]).toEqual([id, true]); }
      for (const h of heads) { expect([id, article.includes(`<b class="run-in">${h}.</b>`)]).toEqual([id, true]); }
      expect(article).toContain(Canon.classes[id]!.defined!.replace(/'/g, '&#39;').slice(0, 30));
    }
  });
});
